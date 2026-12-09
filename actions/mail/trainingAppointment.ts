import 'server-only';

import {TrainingAppointment} from "@/generated/prisma/client";
import {User} from "next-auth";
import {FROM_EMAIL, mailTransport} from "@/lib/email";
import {appointmentScheduled} from "@/templates/TrainingAppointment/AppointmentScheduled";
import {appointmentUpdated} from "@/templates/TrainingAppointment/AppointmentUpdated";
import {appointmentCanceled} from "@/templates/TrainingAppointment/AppointmentCanceled";
import {appointmentWarning} from "@/templates/TrainingAppointment/AppointmentWarning";
import {appointmentCanceledTrainer} from "@/templates/TrainingAppointment/AppointmentCanceledTrainer";
import {createEvent} from "ics";

// the scheduled and updated emails go to everyone in the appointment and include it as a calendar event
const sendTrainingAppointmentCalendarEmail = async (subject: string, html: string, trainingAppointment: TrainingAppointment, student: User, trainer: User, duration: number, additionalTrainers: User[]) => {
    const {error, value} = createEvent({
        start: trainingAppointment.start.getTime(),
        duration: {minutes: duration},
        title: `Training Appointment with ${trainer.fullName}`,
    });
    if (error || !value) throw new Error(`Failed to create ICS file: ${error?.message}`);

    await mailTransport.sendMail({
        from: FROM_EMAIL,
        to: FROM_EMAIL,
        bcc: [student.email, trainer.email, ...additionalTrainers.map((t) => t.email)].join(','),
        subject,
        html,
        attachments: [
            {
                filename: "training-appointment.ics",
                content: value,
                contentType: "text/calendar",
            },
        ],
    })
}

export const sendTrainingAppointmentScheduledEmail = async (trainingAppointment: TrainingAppointment, student: User, trainer: User, duration: number, additionalTrainers: User[]) => {
    const {html} = await appointmentScheduled(trainingAppointment, student, trainer, additionalTrainers);

    await sendTrainingAppointmentCalendarEmail("Training Appointment Scheduled", html, trainingAppointment, student, trainer, duration, additionalTrainers);
}

export const sendTrainingAppointmentWarningEmail = async (trainingAppointment: TrainingAppointment, student: User, trainer: User) => {
    const {html} = await appointmentWarning(trainingAppointment, student, trainer);

    await mailTransport.sendMail({
        from: FROM_EMAIL,
        to: student.email,
        subject: "REMINDER - Training Appointment Scheduled",
        html,
    })
}

export const sendTrainingAppointmentUpdatedEmail = async (trainingAppointment: TrainingAppointment, student: User, trainer: User, duration: number, additionalTrainers: User[]) => {
    const {html} = await appointmentUpdated(trainingAppointment, student, trainer, additionalTrainers);

    await sendTrainingAppointmentCalendarEmail("Training Appointment Updated", html, trainingAppointment, student, trainer, duration, additionalTrainers);
}

export const sendTrainingAppointmentCanceledEmail = async (trainingAppointment: TrainingAppointment, student: User, trainer: User) => {
    const {html} = await appointmentCanceled(trainingAppointment, student, trainer);

    await mailTransport.sendMail({
        from: FROM_EMAIL,
        to: student.email,
        subject: "Training Appointment Canceled",
        html,
    })
}

export const sendTrainingAppointmentCancelledTrainerEmail = async (trainingAppointment: TrainingAppointment, student: User, trainer: User, additionalTrainers: User[]) => {
    const {html} = await appointmentCanceledTrainer(trainingAppointment, student, trainer);

    await mailTransport.sendMail({
        from: FROM_EMAIL,
        to: [trainer.email, ...additionalTrainers.map((t) => t.email)],
        subject: "Training Appointment Canceled",
        html,
    })
}