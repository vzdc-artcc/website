import 'server-only';

import {User} from "@/types/auth";
import {SoloCertification} from "@/generated/prisma/client";
import {sendEmail} from "@/lib/email";
import {soloAdded} from "@/templates/Solo/SoloAdded";
import {soloDeleted} from "@/templates/Solo/SoloDeleted";
import {soloExpired} from "@/templates/Solo/SoloExpired";

export const sendSoloAddedEmail = async (controller: User, solo: SoloCertification) => {
    const {html} = await soloAdded(controller, solo);
    await sendEmail(controller.email, 'Solo Endorsement Added', html);
}

export const sendSoloDeletedEmail = async (controller: User, solo: SoloCertification) => {
    const {html} = await soloDeleted(controller, solo);
    await sendEmail(controller.email, 'Solo Endorsement Removed', html);
}

export const sendSoloExpiredEmail = async (controller: User, solo: SoloCertification) => {
    const {html} = await soloExpired(controller, solo);
    await sendEmail(controller.email, 'Solo Endorsement Expired', html);
}
