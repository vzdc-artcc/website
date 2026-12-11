import {revalidatePath} from "next/cache";
import {updateSyncTime} from "@/actions/lib/sync";
import prisma from "@/lib/db";
import {UTApi} from "uploadthing/server";
import {verifyUpdaterKey} from "@/lib/update";
import {NextRequest} from "next/server";

export const dynamic = 'force-dynamic';

const ut = new UTApi();

export async function GET(req: NextRequest) {

    if (!(await verifyUpdaterKey(req))) {
        return new Response('Unauthorized', {status: 401});
    }

    const in24Hours = new Date();
    in24Hours.setHours(in24Hours.getHours() + 24);

    const oneDayAgo = new Date();
    oneDayAgo.setHours(oneDayAgo.getHours() - 24);

    await prisma.event.updateMany({
        where: {
            manualPositionsOpen: false,
            start: {
                lte: in24Hours,
            },
            positionsLocked: false,
        },
        data: {
            positionsLocked: true,
        },
    });

    // only events that have not been archived yet
    const archivedEvents = await prisma.event.findMany({
        where: {
            end: {
                lte: oneDayAgo,
            },
            archived: null,
        },
        select: {
            id: true,
            bannerKey: true,
        },
    });

    if (archivedEvents.length > 0) {
        await prisma.event.updateMany({
            where: {
                id: {
                    in: archivedEvents.map((event) => event.id),
                },
            },
            data: {
                archived: new Date(),
                hidden: true,
                positionsLocked: true,
                manualPositionsOpen: false,
                bannerKey: null,
            },
        });

        const bannerKeys = archivedEvents.map((event) => event.bannerKey).filter((key): key is string => !!key);
        if (bannerKeys.length > 0) {
            await ut.deleteFiles(bannerKeys);
        }
    }

    await updateSyncTime({events: new Date(),});

    revalidatePath('/events', 'layout');

    return Response.json({ok: true,});
}