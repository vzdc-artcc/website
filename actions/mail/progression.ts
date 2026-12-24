import 'server-only';

import {TrainingProgression} from "@/generated/prisma/client";
import {User} from "@/types/auth";
import {progressionAssigned} from "@/templates/TrainingProgression/ProgressionAssigned";
import {sendEmail} from "@/lib/email";
import {progressionRemoved} from "@/templates/TrainingProgression/ProgressionRemoved";

export const sendProgressionAssignedEmail = async (student: User, progression: TrainingProgression) => {
    const {html} = await progressionAssigned(student, progression);
    await sendEmail(student.email, "Training Progression Assigned", html);
}

export const sendProgressionRemovedEmail = async (student: User) => {
    const {html} = await progressionRemoved(student);
    await sendEmail(student.email, "Training Progression Removed", html);
}
