'use server';

import prisma from "@/lib/db";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

export const getCriteriaForLesson = async (lessonId: string) => {
    await verifyPermission(isTrainingStaff);

    return prisma.lessonRubricCriteria.findMany({
        where: {
            rubric: {
                Lesson: {
                    id: lessonId,
                },
            },
        },
        include: {
            cells: true,
        },
    });
}
