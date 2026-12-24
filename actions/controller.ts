'use server';

import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {removeVatusaController} from "@/actions/vatusa/roster";
import {sendRosterRemovalEmail} from "@/actions/mail/controller";
import {User} from "@/types/auth";
import {after} from "next/server";
import {verifyPermission} from "@/lib/permissions";

export const purgeControllers = async (ids: string[]) => {
    const session = await verifyPermission((user) => user.staffPositions.some((sp) => ["ATM", "DATM"].includes(sp)));

    // staff cannot purge themselves, and controllers already off the roster are skipped
    const where = {
        id: {
            in: ids.filter((id) => id !== session.user.id),
        },
        controllerStatus: {
            not: "NONE" as const,
        },
    };

    const users = await prisma.user.findMany({
        where,
    });

    await prisma.user.updateMany({
        where: {
            id: {
                in: users.map((user) => user.id),
            },
        },
        data: {
            controllerStatus: "NONE",
            staffPositions: {
                set: [],
            },
            roles: {
                set: [],
            },
        },
    });

    after(async () => {
        const results = await Promise.allSettled(users.flatMap((user) => [
            log("DELETE", "USER", `Purged user ${user.firstName} ${user.lastName} (${user.cid}) from roster.`),
            removeVatusaController(session.user, user.cid, user.controllerStatus === "VISITOR"),
            sendRosterRemovalEmail(user as User),
        ]));
        results.filter((result) => result.status === 'rejected').forEach((result) => console.error(result.reason));
    });

    revalidatePath("/controllers/roster", "layout");
    revalidatePath("/admin/purge-assistant");
}