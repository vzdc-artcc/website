import 'server-only';

import {ChangeBroadcast} from "@/generated/prisma/client";
import {sendBccEmail} from "@/lib/email";
import {broadcastPosted} from "@/templates/Broadcast/BroadcastPosted";

export const sendBroadcastPostedEmail = async (broadcast: ChangeBroadcast, emails: string[]) => {
    const {html} = await broadcastPosted(broadcast);
    await sendBccEmail(emails, `Broadcast: ${broadcast.title}`, html);
}
