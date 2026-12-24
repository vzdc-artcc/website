import 'server-only';

import {sendEmail} from "@/lib/email";
import {User} from "@/types/auth";
import {incidentClosed} from "@/templates/Incident/IncidentClosed";

export const sendIncidentReportClosedEmail = async (reporter: User, reportee: User) => {
    const {html} = await incidentClosed(reporter, reportee);
    await sendEmail(reporter.email, `Incident Report Closed`, html);
}
