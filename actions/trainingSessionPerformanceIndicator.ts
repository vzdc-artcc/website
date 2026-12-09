'use server';

import prisma from "@/lib/db";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

export const getData = async (lessonId: string) => {
    await verifyPermission(isTrainingStaff);

    return prisma.lessonPerformanceIndicator.findUnique({
        where: {
            lessonId,
        },
        include: {
            template: {
                include: {
                    categories: {
                        orderBy: {
                            order: 'asc',
                        },
                        include: {
                            criteria: {
                                orderBy: {
                                    order: 'asc',
                                },
                            },
                        },
                    },
                },
            },
        },
    });
}