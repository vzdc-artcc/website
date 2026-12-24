'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {formatZuluDate} from "@/lib/date";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {
    sendTrainingAppointmentCanceledEmail,
    sendTrainingAppointmentCancelledTrainerEmail,
    sendTrainingAppointmentScheduledEmail,
    sendTrainingAppointmentUpdatedEmail
} from "@/actions/mail/trainingAppointment";
import {createOrUpdateAtcBooking, deleteAtcBooking} from "@/actions/atcBooking";
import {isTaOrAta, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {appointmentInformationInclude, getLessonsDuration} from "@/lib/training";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";

// only the trainer of the appointment or the TA/ATA can change it (same as the training appointment pages)
const canModify = (user: User, trainerId: string) => user.id === trainerId || isTaOrAta(user);

// the emails need the full student and trainer, this is never sent to the browser
const emailInclude = {
    student: true,
    trainer: true,
    lessons: true,
    additionalTrainers: {
        include: {
            trainer: true,
        },
    },
} satisfies Prisma.TrainingAppointmentInclude;

const revalidateAppointmentPaths = () => {
    revalidatePath('/training/your-students');
    revalidatePath(`/training/appointments`);
    revalidatePath(`/training/calendar`);
    revalidatePath(`/profile/overview`);
}

export const fetchTrainingAppointments = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainingAppointmentOrderByWithRelationInput = {};
    if (sort.length > 0 && (sort[0].field === 'start' || sort[0].field === 'environment')) {
        orderBy[sort[0].field] = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.trainingAppointment.count({
            where,
        }),
        prisma.trainingAppointment.findMany({
            orderBy,
            where,
            include: appointmentInformationInclude,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.TrainingAppointmentWhereInput => {
    switch (filter?.field) {
        case 'student':
            return {
                student: userSearchWhere(filter),
            };
        case 'trainer':
            return {
                trainer: userSearchWhere(filter),
            };
        case 'environment':
            return {
                environment: stringFilter(filter),
            };
        case 'lessons':
            return {
                lessons: {
                    some: {
                        identifier: stringFilter(filter),
                    },
                },
            };
        default:
            return {};
    }
}

export const createOrUpdateTrainingAppointment = async (studentId: string, start: string, lessonIds: string[], notes: string, additionalTrainers: {
    trainerId: string,
    description: string,
}[], id?: string) => {

    const session = await verifyPermission(isTrainingStaff);

    const isAtLeastOneHourFromNow = (date: Date) => {
        const now = new Date();
        now.setHours(now.getHours() + 1);
        return date >= now || !!id;
    }

    const trainingAppointmentZ = z.object({
        studentId: z.string().min(1, {
            error: "Student is required"
        }),
        start: z.date({
            error: (issue) => issue.input === undefined ? 'Start date is required' : undefined
        }).refine(isAtLeastOneHourFromNow, {
            error: "Start date must be at least one hour from now"
        }),
        lessonIds: z.array(z.string()).min(1, {
            error: "At least one lesson is required"
        }).max(5, {
            error: "A maximum of 5 lessons is allowed"
        }),
        notes: z.string().max(50, "Notes can only be 50 characters long").toUpperCase(),
        additionalTrainers: z.array(z.object({
            trainerId: z.string().min(1, {
                error: "Trainer is required"
            }),
            description: z.string().min(1, {
                error: "Description is required"
            }).toUpperCase(),
        })),
    });

    const result = trainingAppointmentZ.safeParse({
        studentId,
        start: new Date(start),
        lessonIds,
        notes,
        additionalTrainers,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {data} = result;

    const oldTA = id ? await prisma.trainingAppointment.findUnique({
        where: {
            id,
        },
        select: {
            trainerId: true,
            preparationCompleted: true,
            lessons: {
                select: {
                    id: true,
                },
            },
        },
    }) : null;

    if (id && !oldTA) {
        return {errors: [{message: 'Training appointment not found'}]};
    }

    if (oldTA && !canModify(session.user, oldTA.trainerId)) {
        return {errors: [{message: 'You do not have permission to edit this training appointment.'}]};
    }

    if (data.additionalTrainers.some((t) => t.trainerId === (oldTA?.trainerId || session.user.id))) {
        return {errors: [{message: 'The trainer cannot be an additional trainer.'}]};
    }

    const ta = oldTA ? await prisma.trainingAppointment.update({
        data: {
            start: data.start,
            lessons: {
                set: data.lessonIds.map((lessonId) => ({id: lessonId})),
            },
            // the preparation has to be completed again when the lessons change
            preparationCompleted: oldTA.lessons.length === data.lessonIds.length && oldTA.lessons.every((lesson) => data.lessonIds.includes(lesson.id)) && oldTA.preparationCompleted,
            environment: null,
            doubleBooking: false,
            notes: data.notes,
            additionalTrainers: {
                deleteMany: {},
                create: data.additionalTrainers,
            },
        },
        where: {
            id,
        },
        include: emailInclude,
    }) : await prisma.trainingAppointment.create({
        data: {
            trainerId: session.user.id,
            studentId: data.studentId,
            start: data.start,
            notes: data.notes,
            lessons: {
                connect: data.lessonIds.map((lessonId) => ({id: lessonId})),
            },
            additionalTrainers: {
                create: data.additionalTrainers,
            },
        },
        include: emailInclude,
    });

    await log(oldTA ? "UPDATE" : "CREATE", "TRAINING_APPOINTMENT", `${oldTA ? 'Updated' : 'Created'} training appointment with ${ta.student.fullName} on ${formatZuluDate(ta.start)}`);

    const sendEmail = oldTA ? sendTrainingAppointmentUpdatedEmail : sendTrainingAppointmentScheduledEmail;
    after(() => sendEmail(ta, ta.student as User, ta.trainer as User, getLessonsDuration(ta.lessons), ta.additionalTrainers.map((at) => at.trainer) as User[]).catch(console.error));

    // the old booking is replaced (or removed when there is no live lesson anymore)
    if (ta.atcBookingId) {
        await deleteAtcBooking(ta.atcBookingId);
    }

    const liveLesson = ta.lessons.find((l => l.location === 1));
    let atcBookingId: string | null = null;
    let bookingError: string | undefined;

    if (liveLesson) {
        const bookingEnd = new Date(ta.start.getTime() + liveLesson.duration * 60000);

        const res = await createOrUpdateAtcBooking({
            cid: Number(ta.trainer.cid),
            start: ta.start.toISOString().replace(/\.\d{3}Z$/, '').replace('T', ' '),
            end: bookingEnd.toISOString().replace(/\.\d{3}Z$/, '').replace('T', ' '),
            callsign: liveLesson.position,
            type: 'training',
        });

        if (typeof res === 'string') {
            bookingError = res;
        } else {
            atcBookingId = res.id + "";
        }
    }

    if (atcBookingId !== ta.atcBookingId) {
        await prisma.trainingAppointment.update({
            where: {
                id: ta.id,
            },
            data: {
                atcBookingId,
            },
        });
    }

    revalidateAppointmentPaths();

    if (bookingError) {
        return {errors: [{message: `Training appointment was saved, but encountered the following error when creating an ATC booking: ${bookingError}`}]};
    }

    return {};
}

export const deleteTrainingAppointment = async (id: string, fromAdmin?: boolean) => {
    const session = await verifyPermission(isTrainingStaff);

    const oldTA = await prisma.trainingAppointment.findUnique({
        where: {
            id,
        },
        select: {
            trainerId: true,
        },
    });

    if (!oldTA || !canModify(session.user, oldTA.trainerId)) {
        throw new Error('You do not have permission to perform this action.');
    }

    const ta = await prisma.trainingAppointment.delete({
        where: {
            id,
        },
        include: emailInclude,
    });

    if (ta.atcBookingId) {
        await deleteAtcBooking(ta.atcBookingId);
    }

    revalidateAppointmentPaths();

    await log("DELETE", "TRAINING_APPOINTMENT", `Deleted training appointment with ${ta.student.fullName} on ${formatZuluDate(ta.start)}`)

    after(() => Promise.all([
        sendTrainingAppointmentCanceledEmail(ta, ta.student as User, ta.trainer as User),
        fromAdmin && sendTrainingAppointmentCancelledTrainerEmail(ta, ta.student as User, ta.trainer as User, ta.additionalTrainers.map((at) => at.trainer) as User[]),
    ]).catch(console.error));
}

export const completePreparation = async (id: string) => {
    const session = await verifyPermission();

    await prisma.trainingAppointment.update({
        where: {
            id,
            studentId: session.user.id,
        },
        data: {
            preparationCompleted: true,
        },
    });

    revalidateAppointmentPaths();
}
