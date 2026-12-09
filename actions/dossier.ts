'use server';

import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

export const writeDossier = async (message: string, cid: string) => {

    // users can only write to their own dossier (profanity notice when editing their profile)
    const session = await verifyPermission((user) => isTrainingStaff(user) || user.cid === cid);

    await prisma.dossierEntry.create({
        data: {
            user: {
                connect: {
                    cid,
                }
            },
            writer: {
                connect: {
                    cid: session.user.cid,
                },
            },
            message,
            timestamp: new Date(),
        },
    });
    revalidatePath(`/admin/controller/${cid}`);
}