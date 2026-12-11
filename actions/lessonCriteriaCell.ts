'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {isStaff, verifyPermission} from "@/lib/permissions";

const cellZ = z.object({
    criteriaId: z.string(),
    cellId: z.string().optional(),
    points: z.number().min(0, "Points must be greater than or equal to 0"),
    description: z.string().min(1, "Description must not be empty").max(255, "Description must be less than 255 characters"),
});

const criteriaNameInclude = {
    criteria: {
        select: {
            criteria: true,
        },
    },
};

export const createOrUpdateLessonCriteriaCell = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = cellZ.safeParse({
        criteriaId: formData.get('criteriaId') as string,
        cellId: formData.get('cellId') as string,
        points: Number(formData.get('points')),
        description: formData.get('description') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {criteriaId, cellId, points, description} = result.data;

    const [criteria, samePointsCell] = await Promise.all([
        prisma.lessonRubricCriteria.findUnique({
            where: {
                id: criteriaId,
            },
            select: {
                maxPoints: true,
            },
        }),
        prisma.lessonRubricCell.count({
            where: {
                criteriaId,
                points,
                id: {
                    not: cellId || '',
                },
            },
        }),
    ]);

    if (!criteria) {
        return {errors: [{message: "Criteria not found."}]};
    }

    if (points > criteria.maxPoints) {
        return {errors: [{message: "Points must be less than or equal to the maximum points for this criteria."}]};
    }

    if (samePointsCell > 0) {
        return {errors: [{message: "A cell with the same points already exists for this criteria.  You can add an OR to the description if there are multiple ways to earn the same points."}]};
    }

    const criteriaCell = await prisma.lessonRubricCell.upsert({
        where: {
            id: cellId || '',
        },
        update: {
            points,
            description,
        },
        create: {
            points,
            description,
            criteriaId,
        },
        include: criteriaNameInclude,
    });

    await log(cellId ? "UPDATE" : "CREATE", "LESSON_RUBRIC", `${cellId ? 'Updated' : 'Created'} criteria cell (${criteriaCell.points}) for ${criteriaCell.criteria.criteria}`)

    revalidatePath(`/training/lessons/`, "layout");

    return {criteriaCell};
}

export const deleteLessonCriteriaCell = async (cellId: string) => {
    await verifyPermission(isStaff);

    const cell = await prisma.lessonRubricCell.delete({
        where: {
            id: cellId,
        },
        include: criteriaNameInclude,
    });

    await log("DELETE", "LESSON_RUBRIC", `Deleted criteria cell (${cell.points}) for ${cell.criteria.criteria}`);

    revalidatePath(`/training/lessons/`, "layout");

    return {cell};
}
