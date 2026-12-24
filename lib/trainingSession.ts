import 'server-only';

import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {getRosteredUserOptions} from "@/lib/user";
import {isTrainingStaff} from "@/lib/permissions";

export type TrainingSessionFormData = Awaited<ReturnType<typeof getTrainingSessionFormData>>;

// everything the training session form needs, so it does not have to load it with server actions after it renders.
export const getTrainingSessionFormData = async (trainerId: string, trainingSessionId?: string) => {
    const [lessons, users, assignments, tickets, additionalTrainers] = await Promise.all([
        prisma.lesson.findMany({
            select: {
                id: true,
                identifier: true,
                name: true,
            },
            orderBy: {
                identifier: 'asc',
            },
        }),
        getRosteredUserOptions(),
        prisma.trainingAssignment.findMany({
            where: {
                OR: [
                    {primaryTrainerId: trainerId},
                    {otherTrainers: {some: {id: trainerId}}},
                ],
            },
            select: {
                studentId: true,
            },
        }),
        trainingSessionId ? prisma.trainingTicket.findMany({
            where: {
                sessionId: trainingSessionId,
            },
            select: {
                scores: {
                    select: {
                        criteriaId: true,
                        cellId: true,
                        passed: true,
                    },
                },
                lesson: {
                    select: {
                        id: true,
                        identifier: true,
                        name: true,
                        rubric: {
                            select: {
                                items: {
                                    include: {
                                        cells: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        }) : [],
        trainingSessionId ? prisma.trainingSessionAdditionalTrainer.findMany({
            where: {
                sessionId: trainingSessionId,
            },
            select: {
                trainerId: true,
                description: true,
            },
        }) : [],
    ]);

    const yourStudentIds = assignments.map((a) => a.studentId);

    return {
        lessons,
        // your students are listed first, both groups stay sorted by last name
        students: [
            ...users.filter((u) => yourStudentIds.includes(u.id)),
            ...users.filter((u) => !yourStudentIds.includes(u.id)),
        ],
        trainers: users.filter((u) => isTrainingStaff(u as User)),
        yourStudentIds,
        tickets: tickets.map(({lesson: {rubric, ...lesson}, scores}) => ({
            lesson,
            criteria: rubric?.items || [],
            scores,
            passed: scores.every((score) => score.passed),
        })),
        additionalTrainers,
    };
}
