// shared by client components and server code, so nothing here can touch the database.

import type {Prisma} from "@/generated/prisma/client";

export const TRAINING_ENVIRONMENTS = process.env.TRAINING_ENVIRONMENTS?.split(",") || ["ERR-CONFIG"];
export const BUFFER_TIME = Number(process.env.BUFFER_TIME) || 15; // in minutes

export const getLessonsDuration = (lessons: { duration: number, }[]) => {
    return lessons.reduce((total, lesson) => total + lesson.duration, 0);
}

export const getAppointmentEnd = (start: Date, lessons: { duration: number, }[]) => {
    return new Date(start.getTime() + getLessonsDuration(lessons) * 60 * 1000);
}

export const getSessionHours = (sessions: { start: Date, end: Date, }[]) => {
    return sessions.reduce((total, session) => total + (session.end.getTime() - session.start.getTime()) / (1000 * 60 * 60), 0);
}

export const getDisplayName = (user: { preferredName?: string | null, firstName: string | null, lastName: string | null, }) => {
    return user.preferredName || `${user.firstName} ${user.lastName}`;
}

export const getLastSessionColor = (date: Date): 'success' | 'warning' | 'error' => {
    const oneWeekInMs = 7 * 24 * 60 * 60 * 1000;
    const timeSince = Date.now() - new Date(date).getTime();

    if (timeSince > 2 * oneWeekInMs) {
        return 'error';
    } else if (timeSince > oneWeekInMs) {
        return 'warning';
    }
    return 'success';
}

// the step a student has to pass to finish a progression
export const getLastRequiredStep = <T extends { optional: boolean, }>(steps: T[]) => steps.findLast((step) => !step.optional);

const appointmentUserSelect = {
    select: {
        id: true,
        cid: true,
        firstName: true,
        lastName: true,
        fullName: true,
        rating: true,
    },
};

// what the appointment table, calendar and information dialog show
export const appointmentInformationInclude = {
    student: appointmentUserSelect,
    trainer: appointmentUserSelect,
    lessons: {
        select: {
            id: true,
            identifier: true,
            name: true,
            duration: true,
        },
    },
    additionalTrainers: {
        select: {
            trainer: {
                select: {
                    fullName: true,
                },
            },
        },
    },
} satisfies Prisma.TrainingAppointmentInclude;

export type TrainingAppointmentInformation = Prisma.TrainingAppointmentGetPayload<{
    include: typeof appointmentInformationInclude,
}>;

// the last session of a student and the result of each lesson in it, for the student tables
export const lastTrainingSessionArgs = {
    orderBy: {
        start: 'desc',
    },
    select: {
        id: true,
        start: true,
        tickets: {
            select: {
                id: true,
                passed: true,
                lesson: {
                    select: {
                        id: true,
                        identifier: true,
                    },
                },
            },
        },
    },
    take: 1,
} satisfies Prisma.TrainingSessionFindManyArgs;

// the student and trainer chips of the training tables
export const trainingUserChipSelect = {
    id: true,
    cid: true,
    firstName: true,
    lastName: true,
    rating: true,
    controllerStatus: true,
} satisfies Prisma.UserSelect;
