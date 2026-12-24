'use server';

import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma, TrainingProgression} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {User} from "@/types/auth";
import {sendProgressionAssignedEmail, sendProgressionRemovedEmail} from "@/actions/mail/progression";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {assignNextProgressionOrRemove, getProgressionStatus as getStatus} from "@/lib/progression";
import {after} from "next/server";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";
import {trainingUserChipSelect} from "@/lib/training";

const revalidateAssignmentPaths = () => {
    revalidatePath('/training/progressions/assignments', 'layout');
    revalidatePath('/profile/overview');
}

export const setProgressionAssignment = async (id: string, progressionId: string) => {
    await verifyPermission(isStaff);

    const user = await prisma.user.update({
        where: {
            id,
        },
        data: {
            trainingProgression: {
                connect: {
                    id: progressionId,
                },
            },
        },
        include: {
            trainingProgression: true,
        },
    });

    await log("UPDATE", "TRAINING_PROGRESSION_ASSIGNMENT", `Assigned training progression ${user.trainingProgression?.name} to ${user.firstName} ${user.lastName} (${user.cid})`);

    after(() => sendProgressionAssignedEmail(user as User, user.trainingProgression as TrainingProgression).catch(console.error));

    revalidateAssignmentPaths();
}

export const fetchProgressionAssignments = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.UserOrderByWithRelationInput = {};

    if (sort.length > 0) {
        const sortModel = sort[0];
        if (sortModel.field === 'trainingProgression') {
            orderBy.trainingProgression = {
                name: sortModel.sort === 'asc' ? 'asc' : 'desc',
            };
        }
    }


    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.user.count({
            where,
        }),
        prisma.user.findMany({
            orderBy,
            where,
            select: {
                ...trainingUserChipSelect,
                trainingProgression: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.UserWhereInput => {
    const hasProgression: Prisma.UserWhereInput = {
        trainingProgression: {
            isNot: null,
        },
    };

    switch (filter?.field) {
        case 'student':
            return {
                ...hasProgression,
                ...userSearchWhere(filter),
            };
        case 'trainingProgression':
            return {
                trainingProgression: {
                    name: stringFilter(filter),
                },
            };
        default:
            return hasProgression;
    }
}

export const deleteProgressionAssignment = async (id: string) => {
    await verifyPermission(isStaff);

    const user = await prisma.user.update({
        where: {
            id,
        },
        data: {
            trainingProgression: {
                disconnect: true,
            },
        },
    });

    await log("DELETE", "TRAINING_PROGRESSION_ASSIGNMENT", `Deleted training progression assignment for ${user.firstName} ${user.lastName} (${user.cid})`);

    after(() => sendProgressionRemovedEmail(user as User).catch(console.error));

    revalidateAssignmentPaths();
}

export const getProgressionStatus = async (id: string) => {
    await verifyPermission((user) => isTrainingStaff(user) || user.id === id);

    return getStatus(id);
}

export const completeProgression = async () => {
    const session = await verifyPermission();

    const user = await prisma.user.findUnique({
        where: {
            id: session.user.id,
        },
        select: {
            id: true,
            trainingProgression: true,
        },
    });

    if (!user?.trainingProgression) {
        return;
    }

    await assignNextProgressionOrRemove(user.id, user.trainingProgression, true);
}
