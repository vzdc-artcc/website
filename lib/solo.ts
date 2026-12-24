import 'server-only';

import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {User} from "@/types/auth";
import {deleteVatusaSolo} from "@/actions/vatusa/controller";
import {sendSoloExpiredEmail} from "@/actions/mail/solo";

// these are also used by the solo updater (no session), so they cannot be server actions.

export const revalidateSoloPaths = () => {
    revalidatePath('/training/solos');
    revalidatePath('/controllers/roster', 'layout');
}

// deletes the solo and sets the certification back to unrestricted (when it is given automatically) or none
export const deleteSoloAndResetCertification = async (id: string) => {
    return prisma.$transaction(async (tx) => {
        const solo = await tx.soloCertification.delete({
            where: {
                id,
            },
            include: {
                controller: true,
                certificationType: {
                    select: {
                        autoAssignUnrestricted: true,
                    },
                },
            },
        });

        await tx.certification.update({
            where: {
                certificationTypeId_userId: {
                    certificationTypeId: solo.certificationTypeId,
                    userId: solo.userId,
                },
            },
            data: {
                certificationOption: solo.certificationType.autoAssignUnrestricted ? 'UNRESTRICTED' : 'NONE',
            },
        });

        return solo;
    });
}

export const deleteExpiredSolos = async () => {
    const solos = await prisma.soloCertification.findMany({
        where: {
            expires: {
                lte: new Date(),
            },
        },
        select: {
            id: true,
        },
    });

    const results = await Promise.allSettled(solos.map(async ({id}) => {
        const solo = await deleteSoloAndResetCertification(id);

        await log('DELETE', 'SOLO_CERTIFICATION', `Deleted expired solo endorsement ${solo.position} for ${solo.controller.firstName} ${solo.controller.lastName}`);

        await Promise.all([
            sendSoloExpiredEmail(solo.controller as User, solo),
            deleteVatusaSolo(solo.controller.cid, solo.position),
        ]);
    }));

    results.filter((result) => result.status === 'rejected').forEach((result) => console.error(result.reason));

    revalidateSoloPaths();
}
