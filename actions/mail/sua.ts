import 'server-only';
import {User} from "@/types/auth";
import {SuaBlock} from "@/generated/prisma/client";
import {sendEmail} from "@/lib/email";
import {missionCreated} from "@/templates/SuaRequest/MissionCreated";

export const sendMissionCreatedEmail = async (controller: User, sua: SuaBlock) => {
    const {html} = await missionCreated(controller, sua);
    await sendEmail(controller.email, 'SUA Mission Created', html);
}
