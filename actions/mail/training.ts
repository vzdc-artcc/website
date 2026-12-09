import 'server-only';

import {Lesson, OtsRecommendation, TrainingSession} from "@/generated/prisma/client";
import {User} from "next-auth";
import {FROM_EMAIL, mailTransport} from "@/lib/email";
import {trainingSessionCreated} from "@/templates/TrainingSession/TrainingSessionCreated";
import {instructorNotification} from "@/templates/TrainingSession/InstructorNotification";
import {assignmentFulfilledStudent} from "@/templates/TrainingAssignment/AssignmentFulfilledStudent";
import {assignmentPrimaryTrainer} from "@/templates/TrainingAssignment/AssignmentPrimaryTrainer";
import {assignmentOtherTrainer} from "@/templates/TrainingAssignment/AssignmentOtherTrainer";
import {releaseRequestApprovedStudent} from "@/templates/ReleaseRequest/ReleaseRequestApprovedStudent";
import {assignmentTrainerRemoved} from "@/templates/TrainingAssignment/AssignmentTrainerRemoved";
import {assignmentUpdatedStudent} from "@/templates/TrainingAssignment/AssignmentUpdatedStudent";
import {requestDeleted} from "@/templates/AssignmentRequest/RequestDeleted";
import {studentOtsRecNotification} from "@/templates/TrainingSession/StudentOtsRecNotification";
import {studentOtsAssignedNotification} from "@/templates/TrainingSession/StudentOtsAssignedNotification";
import {instructorOtsAssignedNotification} from "@/templates/TrainingSession/InstructorOtsAssignedNotification";
import {instructorOtsUnassignedNotification} from "@/templates/TrainingSession/InstructorOtsUnassignedNotification";
import {studentOtsUnassignedNotification} from "@/templates/TrainingSession/StudentOtsUnassignedNotification";
import {otsRecDeleted} from "@/templates/TrainingSession/OtsRecDeleted";

const sendEmail = (recipient: User, subject: string, html: string) => mailTransport.sendMail({
    from: FROM_EMAIL,
    to: recipient.email,
    subject,
    html,
});

// the recipients are blind copied so they do not see each other's address
const sendBccEmail = (recipients: string[], subject: string, html: string) => mailTransport.sendMail({
    from: FROM_EMAIL,
    to: FROM_EMAIL,
    bcc: recipients.join(', '),
    subject,
    html,
});

export const sendTrainingSessionCreatedEmail = async (student: User, trainingSession: TrainingSession) => {
    const {html} = await trainingSessionCreated(student, trainingSession);
    await sendEmail(student, "New Training Session", html);
}

export const sendInstructorsTrainingSessionCreatedEmail = async (student: User, trainingSession: TrainingSession, lesson: Lesson) => {
    const {html} = await instructorNotification(student, trainingSession, lesson);
    await sendBccEmail(['zdc-instructors@vatusa.net'], `${lesson.identifier} PASS Notification`, html);
}

export const sendStudentOtsRecNotificationEmail = async (student: User, rec: OtsRecommendation) => {
    const {html} = await studentOtsRecNotification(student, rec);
    await sendEmail(student, "OTS Recommendation", html);
}

export const sendStudentOtsAssignedNotificationEmail = async (student: User, instructor: User) => {
    const {html} = await studentOtsAssignedNotification(student, instructor);
    await sendEmail(student, "OTS Assignment", html);
}

export const sendStudentOtsUnassignedNotificationEmail = async (student: User) => {
    const {html} = await studentOtsUnassignedNotification(student);
    await sendEmail(student, "OTS Assignment Removed", html);
}

export const sendInstructorOtsAssignedNotificationEmail = async (student: User, instructor: User) => {
    const {html} = await instructorOtsAssignedNotification(student, instructor);
    await sendEmail(instructor, "OTS Assignment", html);
}

export const sendInstructorOtsUnassignedNotificationEmail = async (student: User, instructor: User) => {
    const {html} = await instructorOtsUnassignedNotification(student, instructor);
    await sendEmail(instructor, "OTS Assignment Removed", html);
}

export const sendOtsRecDeletedEmail = async (student: User, instructor?: User) => {
    const {html} = await otsRecDeleted(student);
    await sendBccEmail(instructor ? [student.email, instructor.email] : [student.email], "OTS Recommendation Deleted", html);
}

export const sendTrainingAssignmentUpdatedEmail = async (student: User, primaryTrainer: User, removedTrainers: User[], addedTrainers: User[], primaryChanged: boolean) => {
    await Promise.all([
        removedTrainers.length > 0 && assignmentTrainerRemoved(student)
            .then(({html}) => sendBccEmail(removedTrainers.map((trainer) => trainer.email), "Training Assignment Updated - Trainer Removed", html)),
        addedTrainers.length > 0 && assignmentOtherTrainer(student, primaryTrainer)
            .then(({html}) => sendBccEmail(addedTrainers.map((trainer) => trainer.email), "Training Assignment Updated - Trainer Added", html)),
        primaryChanged && assignmentPrimaryTrainer(student, primaryTrainer)
            .then(({html}) => sendEmail(primaryTrainer, "Training Assignment Updated - Primary Trainer", html)),
        assignmentUpdatedStudent(student)
            .then(({html}) => sendEmail(student, "Training Assignment Updated", html)),
    ]);
};

export const sendTrainingAssignmentDeletedEmail = async (student: User, trainers: User[]) => {
    await Promise.all([
        releaseRequestApprovedStudent(student, true)
            .then(({html}) => sendEmail(student, "Training Assignment Deleted", html)),
        assignmentTrainerRemoved(student)
            .then(({html}) => sendBccEmail(trainers.map((trainer) => trainer.email), "Training Assignment Released", html)),
    ]);
};

export const sendReleaseRequestApprovedEmail = async (student: User, trainers: User[]) => {
    await Promise.all([
        releaseRequestApprovedStudent(student)
            .then(({html}) => sendEmail(student, "Release Request Approved", html)),
        assignmentTrainerRemoved(student)
            .then(({html}) => sendBccEmail(trainers.map((trainer) => trainer.email), "Release Request Approved", html)),
    ]);
};

export const sendTrainingRequestFulfilledEmail = async (student: User, primaryTrainer: User, otherTrainers: User[]) => {
    await Promise.all([
        assignmentFulfilledStudent(student, primaryTrainer, otherTrainers)
            .then(({html}) => sendEmail(student, "Training Assignment Fulfilled", html)),
        assignmentPrimaryTrainer(student, primaryTrainer)
            .then(({html}) => sendEmail(primaryTrainer, "Training Assignment - Primary", html)),
        assignmentOtherTrainer(student, primaryTrainer)
            .then(({html}) => sendBccEmail(otherTrainers.map((trainer) => trainer.email), "Training Request Fulfilled", html)),
    ]);
};

export const sendTrainingRequestDeletedEmail = async (student: User) => {
    const {html} = await requestDeleted(student);
    await sendEmail(student, "Training Assignment Request Deleted", html);
};
