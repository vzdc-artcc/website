import 'server-only';

import {User} from "@/types/auth";
import {sendEmail} from "@/lib/email";
import {rosterStatusChange} from "@/templates/Controller/RosterStatusChange";

export const sendRosterRemovalEmail = async (controller: User) => {
    const {html} = await rosterStatusChange(controller, "Inactivity");
    await sendEmail(controller.email, "Roster Status Update", html);
}
