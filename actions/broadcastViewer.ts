'use server';

import prisma from "@/lib/db";
import {refresh, revalidatePath} from "next/cache";
import {verifyPermission} from "@/lib/permissions";

// marks the broadcasts as seen (saved for later) or agreed to for the current user. only the broadcasts sent to the user are changed.
export const updateBroadcastsStatus = async (broadcastIds: string[], agreed: boolean) => {
    const session = await verifyPermission();
    const user = {id: session.user.id};

    const broadcasts = await prisma.changeBroadcast.findMany({
        where: {
            id: {
                in: broadcastIds,
            },
            OR: [
                {
                    unseenBy: {
                        some: user,
                    },
                },
                {
                    seenBy: {
                        some: user,
                    },
                },
            ],
        },
        select: {
            id: true,
        },
    });

    await prisma.$transaction(broadcasts.map(({id}) => prisma.changeBroadcast.update({
        where: {
            id,
        },
        data: agreed ? {
            unseenBy: {
                disconnect: user,
            },
            seenBy: {
                disconnect: user,
            },
            agreedBy: {
                connect: user,
            },
        } : {
            unseenBy: {
                disconnect: user,
            },
            seenBy: {
                connect: user,
            },
        },
        select: {
            id: true,
        },
    })));

    // the viewer is in the root layout, so the current page is rendered again without the saved broadcasts
    revalidatePath('/profile/broadcasts');
    refresh();
}
