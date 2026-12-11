'use server';

import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";

const trainingProgressionZ = z.object({
    id: z.string().optional(),
    name: z.string().min(1, {
        error: "Name is required"
    }),
    autoAssignNewHomeObs: z.boolean(),
    autoAssignNewVisitor: z.boolean(),
    nextProgressionId: z.string().optional(),
});

export const createOrUpdateTrainingProgression = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = trainingProgressionZ.safeParse({
        id: formData.get('id') as string,
        name: formData.get('name') as string,
        autoAssignNewHomeObs: formData.get('autoAssignNewHomeObs') === 'on',
        autoAssignNewVisitor: formData.get('autoAssignNewVisitor') === 'on',
        nextProgressionId: formData.get('nextProgressionId') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {id, ...data} = result.data;

    if (id && id === data.nextProgressionId) {
        return {errors: [{message: "A progression cannot point to itself"}]};
    }

    const progressionData = {
        ...data,
        nextProgressionId: data.nextProgressionId || null,
    };

    const trainingProgression = await prisma.trainingProgression.upsert({
        create: progressionData,
        update: progressionData,
        where: {
            id: id || '',
        },
    });

    if (id) {
        await log("UPDATE", "TRAINING_PROGRESSION", `Updated training progression ${trainingProgression.name}`);
    } else {
        await log("CREATE", "TRAINING_PROGRESSION", `Created training progression ${trainingProgression.name}`);
    }

    revalidatePath('/training/progressions', 'layout');

    return {trainingProgression};
}

export const fetchTrainingProgressions = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainingProgressionOrderByWithRelationInput = {};

    if (sort.length > 0) {
        const sortModel = sort[0];
        const direction = sortModel.sort === 'asc' ? 'asc' : 'desc';
        switch (sortModel.field) {
            case 'name':
            case 'autoAssignNewHomeObs':
            case 'autoAssignNewVisitor':
                orderBy[sortModel.field] = direction;
                break;
            case 'steps':
            case 'students':
                orderBy[sortModel.field] = {_count: direction};
                break;
            case 'nextProgression':
                orderBy.nextProgression = {name: direction};
                break;
        }
    }

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.trainingProgression.count({
            where,
        }),
        prisma.trainingProgression.findMany({
            orderBy,
            where,
            select: {
                id: true,
                name: true,
                autoAssignNewHomeObs: true,
                autoAssignNewVisitor: true,
                nextProgression: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                _count: {
                    select: {
                        steps: true,
                        students: true,
                    },
                },
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.TrainingProgressionWhereInput => {
    switch (filter?.field) {
        case 'name':
            return {
                name: stringFilter(filter),
            };
        case 'steps':
            return {
                steps: {
                    some: {
                        lesson: {
                            OR: [
                                {
                                    identifier: stringFilter(filter),
                                },
                                {
                                    name: stringFilter(filter),
                                },
                            ],
                        }
                    },
                },
            };
        case 'students':
            return {
                students: {
                    some: userSearchWhere(filter),
                },
            };
        case 'nextProgression':
            return {
                nextProgression: {
                    name: stringFilter(filter),
                },
            };
        case 'autoAssignNewHomeObs':
            return {
                autoAssignNewHomeObs: filter.value === 'true',
            };
        case 'autoAssignNewVisitor':
            return {
                autoAssignNewVisitor: filter.value === 'true',
            };
        default:
            return {};
    }

}

export const deleteTrainingProgression = async (id: string) => {
    await verifyPermission(isStaff);

    const tp = await prisma.trainingProgression.delete({
        where: {id},
    });

    await log("DELETE", "TRAINING_PROGRESSION", `Deleted training progression ${tp.name}`);

    revalidatePath('/training/progressions', 'layout');
}