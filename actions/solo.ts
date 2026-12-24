'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {addVatusaSolo, deleteVatusaSolo} from "@/actions/vatusa/controller";
import {sendSoloAddedEmail, sendSoloDeletedEmail} from "@/actions/mail/solo";
import {User} from "@/types/auth";
import {Prisma} from "@/generated/prisma/client";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {isInstructorOrWm, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {deleteSoloAndResetCertification, revalidateSoloPaths} from "@/lib/solo";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";
import {trainingUserChipSelect} from "@/lib/training";

const soloZ = z.object({
    controller: z.string().min(1, "Controller is required"),
    certificationType: z.string().min(1, "Certification type is required"),
    position: z.string().min(1, "Position is required"),
    expires: z.date({
        error: "Expiration date is required",
    }),
});

export const addSolo = async (formData: FormData) => {
    await verifyPermission(isInstructorOrWm);

    const result = soloZ.safeParse({
        controller: formData.get('controller') as string,
        certificationType: formData.get('certificationType') as string,
        position: formData.get('position') as string,
        expires: new Date(formData.get('expires') as string),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {controller, certificationType, position, expires} = result.data;

    const soloCertificationType = await prisma.certificationType.findUnique({
        where: {
            id: certificationType,
            canSoloCert: true,
        },
        select: {
            id: true,
        },
    });

    if (!soloCertificationType) {
        return {errors: [{message: "This certification type cannot be solo endorsed."}]};
    }

    const [data] = await prisma.$transaction([
        prisma.soloCertification.create({
            data: {
                userId: controller,
                certificationTypeId: certificationType,
                position,
                expires,
            },
            include: {
                controller: true,
            },
        }),
        prisma.certification.upsert({
            create: {
                certificationOption: 'SOLO',
                certificationTypeId: certificationType,
                userId: controller,
            },
            update: {
                certificationOption: 'SOLO',
            },
            where: {
                certificationTypeId_userId: {
                    certificationTypeId: certificationType,
                    userId: controller,
                },
            },
        }),
    ]);

    await log('CREATE', 'SOLO_CERTIFICATION', `Created solo endorsement ${data.position} for ${data.controller.firstName} ${data.controller.lastName}`);

    after(() => Promise.all([
        sendSoloAddedEmail(data.controller as User, data),
        addVatusaSolo(data.controller.cid, data.position, data.expires),
    ]).catch(console.error));

    revalidateSoloPaths();
}

export const deleteSolo = async (id: string) => {
    await verifyPermission(isTrainingStaff);

    const ss = await deleteSoloAndResetCertification(id);

    await log('DELETE', 'SOLO_CERTIFICATION', `Deleted solo endorsement ${ss.position} for ${ss.controller.firstName} ${ss.controller.lastName}`);

    after(() => Promise.all([
        sendSoloDeletedEmail(ss.controller as User, ss),
        deleteVatusaSolo(ss.controller.cid, ss.position),
    ]).catch(console.error));

    revalidateSoloPaths();
}

export const fetchSoloCertifications = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.SoloCertificationOrderByWithRelationInput = {};
    if (sort.length > 0 && (sort[0].field === 'position' || sort[0].field === 'expires')) {
        orderBy[sort[0].field] = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.soloCertification.count({
            where,
        }),
        prisma.soloCertification.findMany({
            orderBy,
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            select: {
                id: true,
                position: true,
                expires: true,
                controller: {
                    select: trainingUserChipSelect,
                },
                certificationType: {
                    select: {
                        name: true,
                    },
                },
            },
        })
    ]);
};

const getWhere = (filter?: GridFilterItem): Prisma.SoloCertificationWhereInput => {
    switch (filter?.field) {
        case 'controller':
            return {
                controller: userSearchWhere(filter),
            };
        case 'certificationType':
            return {
                certificationType: {
                    name: stringFilter(filter),
                },
            };
        case 'position':
            return {
                position: stringFilter(filter),
            };
        default:
            return {};
    }
};
