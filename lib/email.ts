import 'server-only';

import nodemailer from 'nodemailer';
import {SendEmailCommand, SESv2Client} from "@aws-sdk/client-sesv2";

const {
    AWS_SMTP_FROM,
    AWS_SMTP_REGION,
} = process.env;

const sesClient = new SESv2Client({
    region: AWS_SMTP_REGION,
});

export const mailTransport = nodemailer.createTransport({
    SES: {sesClient, SendEmailCommand},
});

export const FROM_EMAIL = AWS_SMTP_FROM;

type MailOptions = Parameters<typeof mailTransport.sendMail>[0];

export const sendEmail = (to: string, subject: string, html: string, attachments?: MailOptions['attachments']) => mailTransport.sendMail({
    from: FROM_EMAIL,
    to,
    subject,
    html,
    attachments,
});

// the recipients are blind copied so they do not see each other's address
export const sendBccEmail = (recipients: string[], subject: string, html: string, options?: Pick<MailOptions, 'attachments' | 'replyTo'>) => mailTransport.sendMail({
    from: FROM_EMAIL,
    to: FROM_EMAIL,
    bcc: recipients.join(', '),
    subject,
    html,
    ...options,
});

// sends a batch of emails without one failure stopping the rest
export const sendAllEmails = async (emails: Promise<unknown>[]) => {
    const results = await Promise.allSettled(emails);
    results.filter((result) => result.status === 'rejected').forEach((result) => console.error(result.reason));
}
