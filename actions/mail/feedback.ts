import 'server-only';
import {User} from "@/types/auth";
import {sendEmail} from "@/lib/email";
import {Feedback} from "@/generated/prisma/client";
import {newFeedback} from "@/templates/Feedback/NewFeedback";

export const sendNewFeedbackEmail = async (controller: User, feedback: Feedback) => {
    const {html} = await newFeedback(controller, feedback);
    await sendEmail(controller.email, "New Feedback Released", html);
}
