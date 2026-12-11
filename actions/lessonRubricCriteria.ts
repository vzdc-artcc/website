'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {isStaff, verifyPermission} from "@/lib/permissions";

const criteriaZ = z.object({
    lessonId: z.string(),
    rubricCriteriaId: z.string().optional(),
    rubricId: z.string().optional(),
    criteria: z.string().min(1, "Name is required").max(255, "Name is too long"),
    maxPoints: z.number().min(1, "Maximum points must be greater than or equal to 1"),
    passing: z.number().min(0, "Passing points must be greater than or equal to 0"),
    description: z.string().min(1, "Description is required"),
}).refine((data) => data.passing <= data.maxPoints, {
    error: "Passing points must be less than or equal to the maximum points",
    path: ['passing'],
});

const lessonIdentifierInclude = {
    rubric: {
        select: {
            Lesson: {
                select: {
                    identifier: true,
                },
            },
        },
    },
};

export const createOrUpdateLessonRubricCriteria = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = criteriaZ.safeParse({
        lessonId: formData.get('lessonId') as string,
        rubricCriteriaId: formData.get('rubricCriteriaId') as string,
        rubricId: formData.get('rubricId') as string,
        criteria: formData.get('criteria') as string,
        maxPoints: Number(formData.get('maxPoints')),
        passing: Number(formData.get('passing')),
        description: formData.get('description') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {lessonId, rubricCriteriaId, rubricId, ...data} = result.data;

    const rubricCriteria = rubricCriteriaId ? await prisma.lessonRubricCriteria.update({
        where: {
            id: rubricCriteriaId,
        },
        data,
        include: lessonIdentifierInclude,
    }) : await prisma.lessonRubricCriteria.create({
        data: {
            ...data,
            rubric: {
                connectOrCreate: {
                    create: {
                        Lesson: {
                            connect: {
                                id: lessonId,
                            },
                        },
                    },
                    where: {
                        id: rubricId,
                    },
                }
            },
        },
        include: lessonIdentifierInclude,
    });

    if (rubricCriteriaId) {
        await log("UPDATE", "LESSON_RUBRIC", `Updated rubric criteria ${rubricCriteria.criteria} from lesson ${rubricCriteria.rubric.Lesson?.identifier}`)
    } else {
        await log("CREATE", "LESSON_RUBRIC", `Created rubric criteria ${rubricCriteria.criteria} for lesson ${rubricCriteria.rubric.Lesson?.identifier}`)
    }

    revalidatePath(`/training/lessons/`, "layout");

    return {rubricCriteria};
}

export const deleteLessonRubricCriteria = async (id: string) => {
    await verifyPermission(isStaff);

    const criteria = await prisma.lessonRubricCriteria.delete({
        where: {
            id,
        },
        include: lessonIdentifierInclude,
    });

    await log("DELETE", "LESSON_RUBRIC", `Deleted rubric criteria ${criteria.criteria} from lesson ${criteria.rubric.Lesson?.identifier}`);

    revalidatePath(`/training/lessons/`, "layout");
}
