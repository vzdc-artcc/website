'use server';

import {CertificationOption} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {after} from "next/server";
import {z} from "zod";
import {writeDossier} from "@/actions/dossier";
import {log} from "@/actions/lib/log";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";

const certificationsZ = z.object({
    dossier: z.string().trim().min(1, 'Dossier entry is required!'),
    certifications: z.array(z.object({
        certificationTypeId: z.string(),
        certificationOption: z.enum(CertificationOption),
    })),
});

export const saveCertifications = async (cid: string, certifications: {
    certificationTypeId: string,
    certificationOption: CertificationOption,
}[], dossier: string) => {
    await verifyPermission(isTrainingStaff);

    const result = certificationsZ.safeParse({dossier, certifications});
    if (!result.success) {
        return {errors: result.error.issues};
    }

    const [user, certificationTypes] = await Promise.all([
        prisma.user.findUniqueOrThrow({
            where: {
                cid,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                soloCertifications: {
                    select: {
                        certificationTypeId: true,
                    },
                },
            },
        }),
        prisma.certificationType.findMany({
            where: {
                id: {
                    in: result.data.certifications.map((c) => c.certificationTypeId),
                },
            },
            select: {
                id: true,
                certificationOptions: true,
            },
        }),
    ]);

    // a certification with a solo endorsement is changed by the solo, and only the type's own options (or none) can be given
    const changes = result.data.certifications.filter(({certificationTypeId, certificationOption}) => {
        const certificationType = certificationTypes.find((ct) => ct.id === certificationTypeId);
        return certificationType
            && !user.soloCertifications.some((solo) => solo.certificationTypeId === certificationTypeId)
            && (certificationOption === 'NONE' || certificationType.certificationOptions.includes(certificationOption));
    });

    await prisma.$transaction(changes.map(({certificationTypeId, certificationOption}) => prisma.certification.upsert({
        where: {
            certificationTypeId_userId: {
                certificationTypeId,
                userId: user.id,
            },
        },
        create: {
            certificationOption,
            certificationTypeId,
            userId: user.id,
        },
        update: {
            certificationOption,
        },
    })));

    await writeDossier(result.data.dossier, cid);
    after(() => log("UPDATE", "CERTIFICATION", `Updated certifications for ${user.firstName} ${user.lastName} (${cid})`));

    revalidatePath(`/admin/controller/${cid}`);
    revalidatePath(`/training/controller/${cid}`);
    revalidatePath('/controllers/roster', 'layout');
    revalidatePath('/profile/overview');
    return {};
}

export const fetchCertifications = async (cid: string) => {
    // used by onboarding to show the user's own certifications
    await verifyPermission((user) => user.cid === cid || isStaff(user));

    const [certificationTypes, certifications] = await Promise.all([
        prisma.certificationType.findMany({
            orderBy: {
                order: 'asc',
            },
            select: {
                id: true,
                name: true,
            },
        }),
        prisma.certification.findMany({
            where: {
                controller: {
                    cid,
                },
            },
            select: {
                certificationTypeId: true,
                certificationOption: true,
            },
        }),
    ]);

    return certificationTypes.map((certificationType) => ({
        certification: certificationType.name,
        status: certifications.find((c) => c.certificationTypeId === certificationType.id)?.certificationOption || 'NONE' as CertificationOption,
    }));
}
