'use server';

import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {OrderItem} from "@/components/Order/OrderList";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {stringFilter} from "@/lib/dataGrid";

const stepZ = z.object({
    stepId: z.string().optional(),
    progressionId: z.string(),
    lessonId: z.string(),
    optional: z.boolean(),
});

const stepNamesInclude = {
    progression: {
        select: {
            name: true,
        },
    },
    lesson: {
        select: {
            identifier: true,
        },
    },
} satisfies Prisma.TrainingProgressionStepInclude;

export const createOrUpdateTrainingProgressionStep = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = stepZ.safeParse({
        stepId: formData.get('stepId') as string,
        progressionId: formData.get('progressionId') as string,
        lessonId: formData.get('lessonId') as string,
        optional: formData.get('optional') === 'on',
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {stepId, progressionId, lessonId, optional} = result.data;

    const matchingStep = await prisma.trainingProgressionStep.findFirst({
        where: {
            progressionId,
            lessonId,
        },
        select: {
            id: true,
        },
    });

    if (matchingStep && matchingStep.id !== stepId) {
        return {errors: [{message: `This lesson is already a step in this progression`}]};
    }

    const step = await prisma.trainingProgressionStep.upsert({
        where: {
            id: stepId || '',
        },
        update: {
            lessonId,
            optional,
        },
        create: {
            progressionId,
            lessonId,
            optional,
        },
        include: stepNamesInclude,
    });

    if (stepId) {
        await log("UPDATE", "TRAINING_PROGRESSION_STEP", `Updated training progression step ${step.lesson.identifier} for ${step.progression.name}`);
    } else {
        await log("CREATE", "TRAINING_PROGRESSION_STEP", `Created training progression step ${step.lesson.identifier} for ${step.progression.name}`);
    }

    revalidatePath(`/training/progressions`, 'layout');

    return {step};
}

export const fetchTrainingProgressionSteps = async (progressionId: string, pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainingProgressionStepOrderByWithRelationInput = {};

    if (sort.length > 0) {
        const sortModel = sort[0];
        switch (sortModel.field) {
            case 'lesson':
                orderBy.lesson = {
                    identifier: sortModel.sort === 'asc' ? 'asc' : 'desc',
                };
                break;
            case 'optional':
                orderBy.optional = sortModel.sort === 'asc' ? 'asc' : 'desc';
                break;
            case 'order':
                orderBy.order = sortModel.sort === 'asc' ? 'asc' : 'desc';
                break;
        }
    }

    const where: Prisma.TrainingProgressionStepWhereInput = {
        progressionId,
        ...getWhere(filter),
    };

    return prisma.$transaction([
        prisma.trainingProgressionStep.count({
            where,
        }),
        prisma.trainingProgressionStep.findMany({
            orderBy,
            where,
            select: {
                id: true,
                lessonId: true,
                optional: true,
                order: true,
                lesson: {
                    select: {
                        id: true,
                        identifier: true,
                    },
                },
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.TrainingProgressionStepWhereInput => {
    switch (filter?.field) {
        case 'lesson':
            return {
                lesson: {
                    identifier: stringFilter(filter),
                },
            };
        case 'optional':
            return {
                optional: filter.value === 'true',
            };
        default:
            return {};
    }
}

export const deleteTrainingProgressionStep = async (id: string) => {
    await verifyPermission(isStaff);

    const tps = await prisma.trainingProgressionStep.delete({
        where: {
            id,
        },
        include: stepNamesInclude,
    });

    await log("DELETE", "TRAINING_PROGRESSION_STEP", `Deleted training progression step ${tps.lesson.identifier} in ${tps.progression.name}`);

    revalidatePath(`/training/progressions`, 'layout');
}

export const updateTrainingProgressionStepOrder = async (progressionId: string, items: OrderItem[]) => {
    await verifyPermission(isStaff);

    const [progression] = await prisma.$transaction([
        prisma.trainingProgression.findUniqueOrThrow({
            where: {
                id: progressionId,
            },
            select: {
                name: true,
            },
        }),
        ...items.map((item) => prisma.trainingProgressionStep.update({
            data: {
                order: item.order,
            },
            where: {
                id: item.id,
                progressionId,
            },
        })),
    ]);

    await log('UPDATE', 'TRAINING_PROGRESSION_STEP', `Updated training step order for ${progression.name}`);

    revalidatePath(`/training/progressions`, 'layout');
}
