import 'server-only';

import {User} from "@/types/auth";
import {sendEmail} from "@/lib/email";
import {visitorAccepted} from "@/templates/Visitor/VisitorAccepted";
import {VisitorApplication} from "@/generated/prisma/client";
import {visitorRejected} from "@/templates/Visitor/VisitorRejected";

export const sendVisitorApplicationAcceptedEmail = async (user: User) => {
    const {html} = await visitorAccepted(user);
    await sendEmail(user.email, "Visitor Application Accepted", html);
}

export const sendVisitorApplicationRejectedEmail = async (user: User, application: VisitorApplication) => {
    const {html} = await visitorRejected(user, application);
    await sendEmail(user.email, "Visitor Application Rejected", html);
}
