'use server';

import {sendBccEmail} from "@/lib/email";
import {z} from "zod";
import {log} from "@/actions/lib/log";
import {customEmail} from "@/templates/CustomEmail";
import {isStaff, verifyPermission} from "@/lib/permissions";
import prisma from "@/lib/db";
import {after} from "next/server";

// the recipients are user ids, and their emails are looked up here
export const sendMail = async (userIds: string[], subject: string, replyTo: string, body: string) => {
    await verifyPermission(isStaff);

    const emailZ = z.object({
        to: z.string().array().min(1, "At least one recipient is required"),
        subject: z.string().min(1, "Subject must not be empty"),
        replyTo: z.email("Reply to must be a valid email address"),
        body: z.string().min(1, "Body is required"),
    });

    const result = emailZ.safeParse({
        to: userIds,
        subject,
        replyTo,
        body,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const recipients = await prisma.user.findMany({
        where: {
            id: {
                in: result.data.to,
            },
            receiveEmail: true,
        },
        select: {
            email: true,
        },
    });
    const to = recipients.map((user) => user.email).filter((email): email is string => !!email);

    if (to.length === 0) {
        return {errors: [{message: "None of the recipients have an email address"}]};
    }

    try {
        const {html} = await customEmail(subject, body);

        await sendBccEmail(to, subject, html, {replyTo});
    } catch (e) {
        console.error(e);
        return {errors: [{message: "An error occurred while sending the email"}]};
    }

    after(() => log("CREATE", "EMAIL", `Sent email to ${to.length} recipients with subject ${subject} and reply to ${replyTo}`));

    return {ok: true};
}