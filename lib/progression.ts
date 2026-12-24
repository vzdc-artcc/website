import 'server-only';

import {TrainingProgression} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {User} from "@/types/auth";
import {sendProgressionAssignedEmail, sendProgressionRemovedEmail} from "@/actions/mail/progression";

// these are also used by the roster updater (no session), so they cannot be server actions.

export const getProgressionStatus = async (id: string) => {

    const user = await prisma.user.findUnique({
        where: {
            id,
        },
        select: {
            trainingProgression: {
                include: {
                    steps: {
                        include: {
                            lesson: {
                                select: {
                                    id: true,
                                    identifier: true,
                                    name: true,
                                },
                            },
                        },
                        orderBy: {
                            order: 'asc',
                        },
                    },
                },
            },
        },
    });

    if (!user?.trainingProgression) return [];

    const {steps, ...progression} = user.trainingProgression;

    // newest first, so the first ticket of a lesson is the latest attempt
    const trainingTickets = await prisma.trainingTicket.findMany({
        where: {
            lessonId: {
                in: steps.map((step) => step.lessonId),
            },
            session: {
                studentId: id,
            },
        },
        select: {
            lessonId: true,
            passed: true,
            session: {
                select: {
                    id: true,
                    start: true,
                },
            },
        },
        orderBy: {
            session: {
                end: 'desc',
            },
        },
    });

    return steps.map(({lesson, ...step}) => {
        const trainingTicket = trainingTickets.find((ticket) => ticket.lessonId === lesson.id);

        return {
            step,
            progression,
            lesson,
            trainingTicket,
            trainingSession: trainingTicket?.session,
            passed: !!trainingTicket?.passed,
        };
    });
}

export type TrainingProgressionStepStatus = Awaited<ReturnType<typeof getProgressionStatus>>[number];

export const assignNextProgressionOrRemove = async (userId: string, currentProgression: TrainingProgression, userInitiated?: boolean) => {

    const status = await getProgressionStatus(userId);

    if (status.some((step) => !step.step.optional && !step.passed)) {
        return;
    }

    const user = await prisma.user.update({
        where: {
            id: userId,
        },
        data: {
            trainingProgressionId: currentProgression.nextProgressionId || null,
        },
        include: {
            trainingProgression: true,
        },
    });

    if (user.trainingProgression) {
        if (userInitiated) {
            await log("UPDATE", "TRAINING_PROGRESSION_ASSIGNMENT", `User forced assigned next progression ${user.trainingProgression.name} to themselves after passing all required training sessions in ${currentProgression.name}`)
        } else {
            await log("UPDATE", "TRAINING_PROGRESSION_ASSIGNMENT", `Automatically assigned next progression ${user.trainingProgression.name} to ${user.firstName} ${user.lastName} (${user.cid}) after passing final required training session in ${currentProgression.name}`)
        }
        sendProgressionAssignedEmail(user as User, user.trainingProgression).catch(console.error);
    } else {
        sendProgressionRemovedEmail(user as User).catch(console.error);
        await log("DELETE", "TRAINING_PROGRESSION_ASSIGNMENT", `Removed progression ${currentProgression.name} from ${user.firstName} ${user.lastName} (${user.cid}) upon passing final required training session.`)
    }

    revalidatePath('/profile/overview');
}