'use server';

import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma, TrainingProgression} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {log} from "@/actions/log";
import {revalidatePath} from "next/cache";
import {User} from "next-auth";
import {sendProgressionAssignedEmail, sendProgressionRemovedEmail} from "@/actions/mail/progression";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {assignNextProgressionOrRemove, getProgressionStatus as getStatus} from "@/lib/progression";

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

    sendProgressionAssignedEmail(user as User, user.trainingProgression as TrainingProgression).catch(console.error);

    revalidatePath('/training/progressions/assignments', 'layout');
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


    return prisma.$transaction([
        prisma.user.count({
            where: getWhere(filter),
        }),
        prisma.user.findMany({
            orderBy,
            where: getWhere(filter),
            include: {
                trainingProgression: true,
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.UserWhereInput => {
    if (!filter) return {
        trainingProgression: {
            isNot: null,
        },
    };

    switch (filter.field) {
        case 'student':
            return {
                trainingProgression: {
                    isNot: null,
                },
                OR: [
                    {
                        cid: {
                            [filter.operator]: filter.value as string,
                            mode: 'insensitive',
                        }
                    },
                    {
                        fullName: {
                            [filter.operator]: filter.value as string,
                            mode: 'insensitive',
                        }
                    },
                ],
            };
        case 'progression':
            return {
                trainingProgression: {
                    name: {
                        [filter.operator]: filter.value as string,
                        mode: 'insensitive',
                    },
                },
            };
        default:
            return {
                trainingProgression: {
                    isNot: null,
                },
            };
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

    sendProgressionRemovedEmail(user as User).catch(console.error);

    revalidatePath('/training/progressions/assignments', 'layout');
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
        include: {
            trainingProgression: true,
        },
    });

    if (!user?.trainingProgression) {
        return;
    }

    await assignNextProgressionOrRemove(user.id, user.trainingProgression, true);
}
