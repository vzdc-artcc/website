import prisma from "@/lib/db";
import {getVatusaAccount} from "@/auth/vatsimProvider";
import {User} from "@/types/auth";
import {isRecentlyRefreshed, saveAccountData} from "@/lib/user";
import {updateSyncTime} from "@/actions/lib/sync";
import {getOperatingInitials} from "@/actions/lib/oi";
import {getRating} from "@/lib/vatsim";
import {sendProgressionAssignedEmail} from "@/actions/mail/progression";
import {assignNextProgressionOrRemove, getProgressionStatus} from "@/lib/progression";
import {verifyUpdaterKey} from "@/lib/update";
import {after, NextRequest} from "next/server";
import {revalidatePath} from "next/cache";
import {getController} from "@/actions/vatusa/controller";

export const dynamic = 'force-dynamic';

const DEV_MODE = process.env['DEV_MODE'] === 'true';

// a sync takes minutes, so a second request while one is running is ignored
let rosterUpdateRunning = false;

export async function GET(req: NextRequest) {

    if (!(await verifyUpdaterKey(req))) {
        return new Response('Unauthorized', {status: 401});
    }

    if (!rosterUpdateRunning) {
        rosterUpdateRunning = true;
        after(async () => {
            try {
                await rosterUpdate();
            } catch (e) {
                console.error('ROSTER SYNC: Failed:', e);
            } finally {
                rosterUpdateRunning = false;
            }
        });
    }

    return Response.json({ok: true, message: 'Roster update started.'});
}

async function rosterUpdate() {

    const [users, autoAssignCerts] = await Promise.all([
        prisma.user.findMany(),
        prisma.certificationType.findMany({
            where: {
                autoAssignUnrestricted: true,
            },
            select: {
                id: true,
            },
        }),
    ]);

    // initials given out during this run are taken too
    const takenInitials = users.map((user) => user.operatingInitials).filter((initial): initial is string => !!initial);

    let controllerCount = 0;
    console.log(`ROSTER SYNC: Starting with ${users.length} users.`);

    for (const user of users) {

        // excluded users keep their roster status and roles, but their name, email and rating are still refreshed
        let account: Awaited<ReturnType<typeof getVatusaAccount>>['account'];

        if (!user.excludedFromVatusaRosterUpdate) {
            let vatusaData;
            try {
                vatusaData = await getVatusaAccount(user.cid);
            } catch (e) {
                console.error(`ROSTER SYNC: Failed to fetch VATUSA data for user CID ${user.cid}:`, e);
                continue;
            }
            const {status} = vatusaData;
            account = vatusaData.account;

            let newOperatingInitials = user.operatingInitials;
            let showWelcomeMessage = user.showWelcomeMessage;
            if (status.controllerStatus === "NONE") {
                newOperatingInitials = null;
                await prisma.$transaction([
                    prisma.trainingAssignmentRequest.deleteMany({
                        where: {
                            studentId: user.id,
                        },
                    }),
                    prisma.trainingAssignment.deleteMany({
                        where: {
                            studentId: user.id,
                        },
                    }),
                    prisma.lOA.deleteMany({
                        where: {
                            userId: user.id,
                        },
                    }),
                ]);
            } else if (user.controllerStatus === "NONE" || !user.operatingInitials) {
                showWelcomeMessage = true;
                newOperatingInitials = await getOperatingInitials(user.firstName || '', user.lastName || '', takenInitials);
                takenInitials.push(newOperatingInitials);
            }

            if (DEV_MODE) {
                await prisma.user.update({
                    where: {
                        id: user.id
                    },
                    data: {
                        controllerStatus: "HOME",
                        showWelcomeMessage: true,
                        operatingInitials: newOperatingInitials,
                        roles: {
                            set: ['CONTROLLER', 'MENTOR', 'INSTRUCTOR', 'STAFF', 'EVENT_STAFF'],
                        },
                        staffPositions: {
                            set: ['ATM'],
                        },
                    },
                });
                continue;
            }

            await prisma.user.update({
                where: {
                    id: user.id
                },
                data: {
                    controllerStatus: status.controllerStatus,
                    showWelcomeMessage: showWelcomeMessage,
                    joinDate: status.joinDate,
                    operatingInitials: newOperatingInitials,
                    roles: {
                        set: status.roles,
                    },
                    staffPositions: {
                        set: status.staffPositions,
                    },
                },
            });

            if (user.rating > 1 && autoAssignCerts.length > 0) {
                await assignUnrestrictedCertifications(user.id, autoAssignCerts.map((certificationType) => certificationType.id));
            }
        }

        await updateProgressionAssignments(user as User);

        await updateProgressionCompletions(user as User);

        if (!isRecentlyRefreshed(user)) {
            account ??= await getController(user.cid);
            if (account) {
                await saveAccountData(user.id, account);
            }
        }

        controllerCount++;
        console.log(`ROSTER SYNC: ${controllerCount}/${users.length}`);
    }

    await updateSyncTime({roster: new Date()});

    revalidatePath('/', 'layout');
}

// certification types marked to auto assign become unrestricted, unless the controller already holds them
const assignUnrestrictedCertifications = async (userId: string, certificationTypeIds: string[]) => {
    const held = await prisma.certification.findMany({
        where: {
            userId,
            certificationTypeId: {
                in: certificationTypeIds,
            },
            certificationOption: {
                not: 'NONE',
            },
        },
        select: {
            certificationTypeId: true,
        },
    });

    const missing = certificationTypeIds.filter((id) => !held.some((certification) => certification.certificationTypeId === id));

    if (missing.length === 0) return;

    await prisma.$transaction(missing.map((certificationTypeId) => prisma.certification.upsert({
        where: {
            certificationTypeId_userId: {
                userId,
                certificationTypeId,
            },
        },
        create: {
            userId,
            certificationTypeId,
            certificationOption: 'UNRESTRICTED',
        },
        update: {
            certificationOption: 'UNRESTRICTED',
        },
    })));
}

const updateProgressionAssignments = async (user: User) => {
    if (!user.flagAutoAssignSinglePass && user.controllerStatus === 'HOME' && getRating(user.rating) === 'OBS') {

        const newHomeObsProgression = await prisma.trainingProgression.findFirst({
            where: {
                autoAssignNewHomeObs: true,
            },
        });
        if (newHomeObsProgression) {
            await prisma.user.update({
                where: {
                    id: user.id,
                },
                data: {
                    trainingProgressionId: newHomeObsProgression.id,
                    flagAutoAssignSinglePass: true,
                },
            });

            sendProgressionAssignedEmail(user as User, newHomeObsProgression).catch(console.error);

        }
    }
}

const updateProgressionCompletions = async (user: User) => {
    const progressionStatus = await getProgressionStatus(user.id);

    if (progressionStatus.length === 0) {
        return;
    }

    if (progressionStatus.every(step => step.passed)) {
        await assignNextProgressionOrRemove(user.id, progressionStatus[0].progression);
    }
}