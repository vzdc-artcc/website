import prisma from "@/lib/db";
import {claimSyncRun} from "@/actions/lib/sync";
import {verifyUpdaterKey} from "@/lib/update";
import {NextRequest} from "next/server";
import {updaterTimeout} from "@/lib/timeout";

export const dynamic = 'force-dynamic';

type ActivePosition = { id: string, logId: string, position: string, start: Date, facility: number | null, };

export async function GET(req: NextRequest) {

    if (!(await verifyUpdaterKey(req))) {
        return new Response('Unauthorized', {status: 401});
    }

    if (!(await claimSyncRun('stats', 1000 * 10))) {
        return Response.json({ok: false,});
    }

    const now = new Date();

    const [vatsimData, prefixes, activePositions] = await Promise.all([
        fetchVatsimControllerData(),
        prisma.statisticsPrefixes.findFirst(),
        prisma.controllerPosition.findMany({
            where: {
                active: true,
            },
            select: {
                id: true,
                logId: true,
                position: true,
                start: true,
                facility: true,
                log: {
                    select: {
                        userId: true,
                    },
                },
            },
        }),
    ]);

    // only controllers on this facility's positions count
    const onlineByCid = new Map(vatsimData
        .filter((controller) => prefixes?.prefixes.some((prefix) => controller.callsign.startsWith(prefix + "_")))
        .map((controller) => [controller.cid + '', controller]));

    const onlineUsers = await prisma.user.findMany({
        where: {
            cid: {
                in: [...onlineByCid.keys()],
            },
        },
        select: {
            id: true,
            cid: true,
        },
    });

    const onlineUserIds = new Set(onlineUsers.map((user) => user.id));

    // a user with more than one active position counts the first one
    const activeByUser = new Map<string, ActivePosition>();
    activePositions.forEach((position) => {
        if (!activeByUser.has(position.log.userId)) {
            activeByUser.set(position.log.userId, position);
        }
    });

    const closing: string[] = [];
    const hours: ActivePosition[] = [];
    const opening: { userId: string, position: string, start: Date, facility: number, }[] = [];

    // controllers that went offline: every active position closes, and the first one adds its hours
    activePositions.forEach((position) => {
        if (!onlineUserIds.has(position.log.userId)) {
            closing.push(position.id);
            if (activeByUser.get(position.log.userId) === position) {
                hours.push(position);
            }
        }
    });

    for (const user of onlineUsers) {
        const vatsimUser = onlineByCid.get(user.cid)!;
        const activePosition = activeByUser.get(user.id);

        if (activePosition && vatsimUser.callsign !== activePosition.position) {
            // moved to another position
            closing.push(activePosition.id);
            hours.push(activePosition);
            opening.push({userId: user.id, position: vatsimUser.callsign, start: now, facility: vatsimUser.facility});
        } else if (!activePosition) {
            opening.push({userId: user.id, position: vatsimUser.callsign, start: new Date(vatsimUser.logon_time), facility: vatsimUser.facility});
        }
    }

    // new controllers need a log before their first position
    if (opening.length > 0) {
        await prisma.controllerLog.createMany({
            data: opening.map((open) => ({userId: open.userId})),
            skipDuplicates: true,
        });
    }

    const logs = opening.length > 0 ? await prisma.controllerLog.findMany({
        where: {
            userId: {
                in: opening.map((open) => open.userId),
            },
        },
        select: {
            id: true,
            userId: true,
        },
    }) : [];

    const logIds = new Map(logs.map((log) => [log.userId, log.id]));

    const month = now.getUTCMonth();
    const year = now.getUTCFullYear();

    await prisma.$transaction([
        prisma.controllerPosition.updateMany({
            where: {
                id: {
                    in: closing,
                },
            },
            data: {
                active: false,
                end: now,
            },
        }),
        ...hours.map((position) => {
            const added = getFacilityHours(getFacilityType(position.facility || 0), getHoursControlledSinceLastUpdate(now, position.start));
            return prisma.controllerLogMonth.upsert({
                where: {
                    logId_month_year: {
                        logId: position.logId,
                        month,
                        year,
                    },
                },
                create: {
                    logId: position.logId,
                    month,
                    year,
                    ...added,
                },
                update: {
                    deliveryHours: {increment: added.deliveryHours},
                    groundHours: {increment: added.groundHours},
                    towerHours: {increment: added.towerHours},
                    approachHours: {increment: added.approachHours},
                    centerHours: {increment: added.centerHours},
                },
            });
        }),
        prisma.controllerPosition.createMany({
            data: opening.map((open) => ({
                logId: logIds.get(open.userId)!,
                position: open.position,
                start: open.start,
                facility: open.facility,
                active: true,
            })),
        }),
        // controlling during an approved LOA ends it
        prisma.lOA.deleteMany({
            where: {
                userId: {
                    in: [...onlineUserIds],
                },
                start: {
                    lte: now,
                },
                end: {
                    gte: now,
                },
                status: 'APPROVED',
            },
        }),
    ]);

    return Response.json({ok: true,});
}

const fetchVatsimControllerData = async () => {
    const res = await fetch('https://data.vatsim.net/v3/vatsim-data.json', {
        signal: updaterTimeout(),
        cache: "no-store",
    });

    if (!res.ok) {
        throw new Error(`VATSIM data feed returned ${res.status}`);
    }

    const data: {
        cid: number,
        callsign: string,
        facility: number,
        frequency: string,
        last_updated: string,
        logon_time: string,
    }[] = (await res.json()).controllers;
    return data.filter((controller) => !controller.frequency.startsWith('199'));
}

const getHoursControlledSinceLastUpdate = (now: Date, then: Date) => {
    return (now.getTime() - then.getTime()) / 1000 / 60 / 60;
}

const getFacilityHours = (facility: string, hours: number) => ({
    deliveryHours: facility === 'DEL' ? hours : 0,
    groundHours: facility === 'GND' ? hours : 0,
    towerHours: facility === 'TWR' ? hours : 0,
    approachHours: facility === 'APP' ? hours : 0,
    centerHours: facility === 'CTR' ? hours : 0,
});

const getFacilityType = (facility: number) => {
    switch (facility) {
        case 0:
            return 'OBS';
        case 1:
            return 'FSS';
        case 2:
            return 'DEL';
        case 3:
            return 'GND';
        case 4:
            return 'TWR';
        case 5:
            return 'APP';
        case 6:
            return 'CTR';
        default:
            return 'UNK';
    }
}