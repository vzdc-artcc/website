import 'server-only';

import prisma from "@/lib/db";
import {Prisma} from "@/generated/prisma/client";
import {getDisplayName, getSessionHours} from "@/lib/training";
import {getMonth} from "@/lib/date";

// month is 0-indexed. the end of the range is the start of the next month (or year) and is not included.
export const getMonthRangeUTC = (year: number, monthZero: number) => ({
    start: new Date(Date.UTC(year, monthZero, 1)),
    end: new Date(Date.UTC(year, monthZero + 1, 1)),
});

export const getYearRangeUTC = (year: number) => ({
    start: new Date(Date.UTC(year, 0, 1)),
    end: new Date(Date.UTC(year + 1, 0, 1)),
});

export const isValidStatisticsYear = (year: number) => !isNaN(year) && year >= 2000 && year <= new Date().getFullYear();

export const isValidStatisticsMonth = (month: number) => !isNaN(month) && month >= 0 && month <= 11;

type PassRateResult = {
    percentage: number;
    color: 'success' | 'warning' | 'error' | 'default';
    totalEvaluated: number;
};

export function calculatePassRate(passedCount: number, failedCount: number): PassRateResult {
    const totalEvaluated = passedCount + failedCount;
    let percentage = 0;
    let color: PassRateResult['color'] = 'default';

    if (totalEvaluated > 0) {
        percentage = (passedCount / totalEvaluated) * 100;

        if (percentage >= 80) {
            color = 'success';
        } else if (percentage >= 50) {
            color = 'warning';
        } else {
            color = 'error';
        }
    }

    return {
        percentage: parseFloat(percentage.toFixed(2)),
        color,
        totalEvaluated,
    };
}

export type TrainingStatistics = Awaited<ReturnType<typeof getTrainingStatistics>>;

// every statistic counts the sessions that start inside the range. instructorId limits them to one trainer.
export const getTrainingStatistics = async (start: Date, end: Date, instructorId?: string) => {
    const where: Prisma.TrainingSessionWhereInput = {
        start: {
            gte: start,
            lt: end,
        },
        instructorId,
    };

    const [sessions, ticketCounts] = await Promise.all([
        prisma.trainingSession.findMany({
            where,
            select: {
                start: true,
                end: true,
                instructorId: true,
                tickets: {
                    select: {
                        passed: true,
                    },
                },
            },
        }),
        prisma.trainingTicket.groupBy({
            by: ['lessonId', 'passed'],
            where: {
                session: where,
            },
            _count: {
                _all: true,
            },
        }),
    ]);

    const instructorHours = new Map<string, number>();
    const monthlySessions = Array(12).fill(0);

    for (const session of sessions) {
        instructorHours.set(session.instructorId, (instructorHours.get(session.instructorId) || 0) + getSessionHours([session]));
        monthlySessions[session.start.getUTCMonth()]++;
    }

    const topInstructorHours = instructorId ? [] : [...instructorHours.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

    const [lessons, topInstructors] = await Promise.all([
        prisma.lesson.findMany({
            where: {
                id: {
                    in: ticketCounts.map((t) => t.lessonId),
                },
            },
            select: {
                id: true,
                identifier: true,
                name: true,
            },
        }),
        prisma.user.findMany({
            where: {
                id: {
                    in: topInstructorHours.map(([id]) => id),
                },
            },
            select: {
                id: true,
                cid: true,
                firstName: true,
                lastName: true,
                preferredName: true,
            },
        }),
    ]);

    const lessonDistribution = new Map<string, { lesson: string, passed: number, failed: number, }>();

    for (const ticketCount of ticketCounts) {
        const lesson = lessons.find((l) => l.id === ticketCount.lessonId);
        const identifier = lesson?.identifier || lesson?.name || 'Unknown Lesson';
        const distribution = lessonDistribution.get(identifier) || {lesson: identifier, passed: 0, failed: 0};

        if (ticketCount.passed) {
            distribution.passed += ticketCount._count._all;
        } else {
            distribution.failed += ticketCount._count._all;
        }

        lessonDistribution.set(identifier, distribution);
    }

    const distribution = [...lessonDistribution.values()].sort((a, b) => a.lesson.localeCompare(b.lesson));
    const mostRunLesson = distribution.reduce<typeof distribution[number] | undefined>((most, lesson) => {
        return !most || lesson.passed + lesson.failed > most.passed + most.failed ? lesson : most;
    }, undefined);

    return {
        sessions: sessions.length,
        hours: getSessionHours(sessions),
        passed: sessions.filter((s) => s.tickets.every((t) => t.passed)).length,
        failed: sessions.filter((s) => s.tickets.some((t) => !t.passed)).length,
        mostRunLesson: mostRunLesson && {
            identifier: mostRunLesson.lesson,
            count: mostRunLesson.passed + mostRunLesson.failed,
        },
        lessonDistribution: distribution,
        monthlySessions: monthlySessions.map((sessions, month) => ({
            month: getMonth(month).substring(0, 3),
            sessions,
        })),
        topInstructors: topInstructorHours.map(([id, hours]) => {
            const user = topInstructors.find((u) => u.id === id);
            return {
                id,
                cid: user?.cid,
                name: user ? getDisplayName(user) : 'Unknown',
                hours,
            };
        }),
    };
}

export const getAllTrainingHours = async () => {
    const sessions = await prisma.trainingSession.findMany({
        select: {
            start: true,
            end: true,
        },
    });

    return getSessionHours(sessions);
}
