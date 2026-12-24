import 'server-only';

import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {sendLoaExpiredEmail} from "@/actions/mail/loa";

// this is used by the LOA updater (no session), so it cannot be a server action.
export const expireLoas = async () => {
    const expiredLoas = await prisma.lOA.findMany({
        where: {
            end: {
                lt: new Date(),
            },
            status: 'APPROVED',
        },
        include: {
            user: true,
        },
    });

    if (expiredLoas.length === 0) return;

    await prisma.lOA.updateMany({
        where: {
            id: {
                in: expiredLoas.map((loa) => loa.id),
            },
        },
        data: {
            status: "INACTIVE",
        },
    });

    const results = await Promise.allSettled(expiredLoas.map((loa) => sendLoaExpiredEmail(loa.user as User)));
    results.filter((result) => result.status === 'rejected').forEach((result) => console.error(result.reason));
}
