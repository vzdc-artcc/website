'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {getServerSession, User} from "next-auth";
import {authOptions} from "@/auth/auth";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/log";
import {formatZuluDate} from "@/lib/date";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {
    sendTrainingAppointmentCanceledEmail,
    sendTrainingAppointmentCancelledTrainerEmail,
    sendTrainingAppointmentScheduledEmail,
    sendTrainingAppointmentUpdatedEmail
} from "@/actions/mail/trainingAppointment";
import {createOrUpdateAtcBooking, deleteAtcBooking, fetchTrainingBooking} from "@/actions/atcBooking";
import {TrainingAppointmentAdditionalTrainer} from "@/generated/prisma/browser";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

// only the trainer of the appointment or the TA/ATA can change it (same as the training appointment pages)
const canModify = (user: User, trainerId: string) => user.id === trainerId || ["TA", "ATA"].some((sp) => user.staffPositions.includes(sp as any));

export const fetchTrainingAppointments = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainingAppointmentOrderByWithRelationInput = {};
    if (sort.length > 0) {
        orderBy[sort[0].field as keyof Prisma.TrainingAppointmentOrderByWithRelationInput] = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    return prisma.$transaction([
        prisma.trainingAppointment.count({
            where: getWhere(filter),
        }),
        prisma.trainingAppointment.findMany({
            orderBy,
            where: getWhere(filter),
            include: {
                student: true,
                trainer: true,
                lessons: true,
                additionalTrainers: {
                    include: {
                        trainer: true,
                    },
                },
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.TrainingAppointmentWhereInput => {
    if (!filter) {
        return {};
    }

    switch (filter.field) {
        case 'student':
            return {
                student: {
                    OR: [
                        {
                            cid: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                        {
                            fullName: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                    ],
                },
            };
        case 'trainer':
            return {
                trainer: {
                    OR: [
                        {
                            cid: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                        {
                            fullName: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                    ],
                },
            };
        case 'environment':
            return {
                environment: {
                    [filter.operator]: filter.value,
                    mode: 'insensitive',
                }
            };
        case 'lessons':
            return {
                lessons: {
                    some: {
                        identifier: {
                            [filter.operator]: filter.value,
                            mode: 'insensitive',
                        }
                    }
                }
            };
        default:
            return {};
    }
}

export const createOrUpdateTrainingAppointment = async (studentId: string, start: string, lessonIds: string[], notes: string, additionalTrainers: TrainingAppointmentAdditionalTrainer[], id?: string) => {

    const trainer = await verifyPermission(isTrainingStaff);
    const trainerId = trainer.user.id;

    const isAtLeastOneHourFromNow = (date: Date) => {
        const now = new Date();
        now.setHours(now.getHours() + 1);
        return date >= now || !!id;
    }

    const trainingAppointmentZ = z.object({
        id: z.string().optional(),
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
        id,
        studentId,
        start: new Date(start),
        lessonIds,
        notes,
        additionalTrainers,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    if (result.data.additionalTrainers.map((t) => t.trainerId).includes(trainerId)) {
        return {errors: [{message: 'You cannot add yourself as an additional trainer.'}]};
    }

    let ta;

    if (result.data.id) {
        const oldTA = await prisma.trainingAppointment.findUnique({
            where: {
                id: result.data.id,
            },
            include: {
                lessons: {
                    select: {
                        id: true,
                    },
                },
            },
        });

        if (!oldTA) {
            return {errors: [{message: 'Training appointment not found'}]};
        }

        if (!canModify(trainer.user, oldTA.trainerId)) {
            return {errors: [{message: 'You do not have permission to edit this training appointment.'}]};
        }

        await prisma.trainingAppointmentAdditionalTrainer.deleteMany({
            where: {
                appointmentId: result.data.id,
            }
        });

        ta = await prisma.trainingAppointment.update({
            data: {
                start: result.data.start,
                lessons: {
                    disconnect: oldTA.lessons.map((lesson) => ({id: lesson.id})),
                    connect: result.data.lessonIds.map((lessonId) => ({id: lessonId})),
                },
                preparationCompleted: (!oldTA.lessons.every((lesson) => result.data.lessonIds.includes(lesson.id)) || result.data.lessonIds.length !== oldTA.lessons.length) ? false : oldTA.preparationCompleted,
                environment: null,
                doubleBooking: false,
                notes: result.data.notes,
                additionalTrainers: {
                    create: result.data.additionalTrainers,
                },
            },
            where: {
                id: result.data.id,
            },
            include: {
                student: true,
                trainer: true,
                lessons: true,
                additionalTrainers: {
                    include: {
                        trainer: true,
                    },
                },
            },
        });

        await log("UPDATE", "TRAINING_APPOINTMENT", `Updated training appointment with ${ta.student.fullName} on ${formatZuluDate(ta.start)}`);

        sendTrainingAppointmentUpdatedEmail(ta, ta.student as User, trainer.user, ta.lessons.map(l => l.duration).reduce((a, c) => a + c, 0), ta.additionalTrainers.map((at) => at.trainer) as User[]).then();
    } else {
        ta = await prisma.trainingAppointment.create({
            data: {
                trainerId,
                studentId: result.data.studentId,
                start: result.data.start,
                notes: result.data.notes,
                lessons: {
                    connect: result.data.lessonIds.map((lessonId) => ({id: lessonId})),
                },
                additionalTrainers: {
                    create: result.data.additionalTrainers,
                },
            },
            include: {
                student: true,
                trainer: true,
                lessons: true,
                additionalTrainers: {
                    include: {
                        trainer: true,
                    },
                },
            },
        });

        await log("CREATE", "TRAINING_APPOINTMENT", `Created training appointment with ${ta.student.fullName} on ${formatZuluDate(ta.start)}`);

        sendTrainingAppointmentScheduledEmail(ta, ta.student as User, trainer.user, ta.lessons.map(l => l.duration).reduce((a, c) => a + c, 0), ta.additionalTrainers.map((at) => at.trainer) as User[]).then();
    }

    const liveLesson = ta.lessons.find((l => l.location === 1));
    const booking = ta.atcBookingId && (await fetchTrainingBooking(ta.atcBookingId));
    if (liveLesson) {
        const bookingEnd = new Date(ta.start.getTime() + liveLesson.duration * 60000);

        if (booking) {
            await deleteAtcBooking(booking.id + "");
        }
        const res = await createOrUpdateAtcBooking({
            id: ta.atcBookingId ? Number(ta.atcBookingId) : undefined,
            cid: Number(ta.trainer.cid),
            start: ta.start.toISOString().replace(/\.\d{3}Z$/, '').replace('T', ' '),
            end: bookingEnd.toISOString().replace(/\.\d{3}Z$/, '').replace('T', ' '),
            callsign: liveLesson.position,
            type: 'training',
        })
        if (typeof res === 'string') {
            return {errors: [{message: `Training appointment was created, but encountered the following error when creating an ATC booking: ${res}`}]};
        }

        await prisma.trainingAppointment.update({
            where: {
                id: ta.id,
            },
            data: {
                atcBookingId: res.id + "",
            },
        });

    } else if (booking) {
        await deleteAtcBooking(booking.id + "");
    }

    revalidatePath('/training/your-students');
    revalidatePath(`/training/appointments`);
    revalidatePath(`/training/calendar`);
    revalidatePath(`/profile/overview`);

    return {};
}

export const deleteTrainingAppointment = async (id: string, fromAdmin?: boolean) => {
    const session = await verifyPermission(isTrainingStaff);

    const oldTA = await prisma.trainingAppointment.findUnique({
        where: {
            id,
        },
    });

    if (!oldTA || !canModify(session.user, oldTA.trainerId)) {
        throw new Error('You do not have permission to perform this action.');
    }

    const ta = await prisma.trainingAppointment.delete({
        where: {
            id,
        },
        include: {
            student: true,
            trainer: true,
            lessons: true,
            additionalTrainers: {
                include: {
                    trainer: true,
                },
            },
        },
    });

    const liveLesson = ta.lessons.find((l => l.location === 1));
    if (liveLesson) {
        await deleteAtcBooking(ta.atcBookingId + "");
    }

    revalidatePath('/training/your-students');
    revalidatePath(`/training/appointments`);
    revalidatePath(`/training/calendar`);
    revalidatePath(`/profile/overview`);

    await log("DELETE", "TRAINING_APPOINTMENT", `Deleted training appointment with ${ta.student.fullName} on ${formatZuluDate(ta.start)}`)

    sendTrainingAppointmentCanceledEmail(ta, ta.student as User, ta.trainer as User).then();
    if (fromAdmin) {
        sendTrainingAppointmentCancelledTrainerEmail(ta, ta.student as User, ta.trainer as User, ta.additionalTrainers.map((at) => at.trainer) as User[]).then();
    }
}

export const completePreparation = async (id: string) => {
    const session = await getServerSession(authOptions);

    if (!session?.user.id) {
        return {errors: [{message: 'User not authenticated'}]};
    }

    await prisma.trainingAppointment.update({
        where: {
            id,
            studentId: session.user.id,
        },
        data: {
            preparationCompleted: true,
        },
    });

    revalidatePath('/training/your-students');
    revalidatePath(`/training/appointments`);
    revalidatePath(`/training/calendar`);
    revalidatePath(`/profile/overview`);
}