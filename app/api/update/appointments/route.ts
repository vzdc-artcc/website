import prisma from "@/lib/db";
import {updateSyncTime} from "@/actions/lib/sync";
import {sendTrainingAppointmentWarningEmail} from "@/actions/mail/trainingAppointment";
import {User} from "@/types/auth";
import {verifyUpdaterKey} from "@/lib/update";
import {NextRequest} from "next/server";
import {BUFFER_TIME, getAppointmentEnd, TRAINING_ENVIRONMENTS} from "@/lib/training";

export async function GET(req: NextRequest) {

    if (!(await verifyUpdaterKey(req))) {
        return new Response('Unauthorized', {status: 401});
    }

    await assignEnvironments();

    await sendTrainingAppointmentWarningEmails();

    await updateSyncTime({appointments: new Date()});

    return Response.json({ok: true,});
}

const assignEnvironments = async () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - (24 * 60 * 60 * 1000));

    const appointments = await prisma.trainingAppointment.findMany({
        where: {
            start: {
                gte: yesterday,
            },
        },
        select: {
            id: true,
            start: true,
            environment: true,
            doubleBooking: true,
            lessons: {
                select: {
                    duration: true,
                    location: true,
                },
            },
        },
        orderBy: {
            start: 'asc',
        },
    });

    // the time each sweatbox is busy until (including the buffer between sessions)
    const environmentBusyUntil: (Date | undefined)[] = TRAINING_ENVIRONMENTS.map(() => undefined);
    const getBusyUntil = (appointment: typeof appointments[number]) => new Date(getAppointmentEnd(appointment.start, appointment.lessons).getTime() + BUFFER_TIME * 60 * 1000);

    const updates: { id: string, environment: string, doubleBooking: boolean, }[] = [];

    for (const appointment of appointments) {
        const environmentIdx = TRAINING_ENVIRONMENTS.indexOf(appointment.environment || '');

        // appointments that already started keep their sweatbox until they are over
        if (appointment.start < now) {
            if (environmentIdx >= 0) {
                environmentBusyUntil[environmentIdx] = getBusyUntil(appointment);
            }
            continue;
        }

        let environment: string;

        if (appointment.lessons.length > 0 && appointment.lessons.every((lesson) => lesson.location === 1)) {
            environment = "LIVE";
        } else if (appointment.lessons.length > 0 && appointment.lessons.every((lesson) => lesson.location === 0)) {
            environment = "CLASSROOM";
        } else {
            const freeIdx = environmentBusyUntil.findIndex((busyUntil) => !busyUntil || appointment.start >= busyUntil);

            if (freeIdx >= 0) {
                environmentBusyUntil[freeIdx] = getBusyUntil(appointment);
            }

            environment = freeIdx >= 0 ? TRAINING_ENVIRONMENTS[freeIdx] : "DOUBLE_BOOKED";
        }

        const doubleBooking = environment === "DOUBLE_BOOKED";

        if (appointment.environment !== environment || appointment.doubleBooking !== doubleBooking) {
            updates.push({id: appointment.id, environment, doubleBooking});
        }
    }

    await prisma.$transaction(updates.map(({id, ...data}) => prisma.trainingAppointment.update({
        where: {
            id,
        },
        data,
    })));
}

const sendTrainingAppointmentWarningEmails = async () => {
    const now = new Date();
    const in12Hours = new Date(now.getTime() + (1000 * 60 * 60 * 12));

    const trainingAppointments = await prisma.trainingAppointment.findMany({
        where: {
            start: {
                gte: now,
                lte: in12Hours,
            },
            warningEmailSent: false,
        },
        include: {
            student: true,
            trainer: true,
        },
    });

    const results = await Promise.allSettled(trainingAppointments.map((trainingAppointment) => {
        return sendTrainingAppointmentWarningEmail(trainingAppointment, trainingAppointment.student as User, trainingAppointment.trainer as User);
    }));

    results.filter((result) => result.status === 'rejected').forEach((result) => console.error(result.reason));

    // appointments whose email failed are tried again on the next run
    await prisma.trainingAppointment.updateMany({
        where: {
            id: {
                in: trainingAppointments.filter((_, idx) => results[idx].status === 'fulfilled').map((ta) => ta.id),
            },
        },
        data: {
            warningEmailSent: true,
        },
    });
}
