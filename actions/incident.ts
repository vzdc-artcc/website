'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {revalidatePath} from "next/cache";
import {Prisma} from "@/generated/prisma/client";
import {sendIncidentReportClosedEmail} from "@/actions/mail/incident";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {sortOrderBy, userSearchWhere} from "@/lib/dataGrid";
import {formatZuluDate} from "@/lib/date";

const reportZ = z.object({
    reporteeCallsign: z.string(),
    reporterCallsign: z.string().optional(),
    reason: z.string(),
    reporteeId: z.string(),
    timestamp: z.date().refine((d) => d < new Date(), {
        error: 'Date must be in the past.'
    }),
});

export const createIncident = async (formData: FormData) => {
    const session = await verifyPermission();

    const result = reportZ.safeParse({
        reporteeCallsign: formData.get('reporteeCallsign'),
        reporterCallsign: formData.get('reporterCallsign'),
        reason: formData.get('reason'),
        reporteeId: formData.get('reporteeId'),
        timestamp: new Date(formData.get('timestamp') as string),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const report = await prisma.incidentReport.create({
        data: {
            reporter: {
                connect: {
                    id: session.user.id,
                },
            },
            reportee: {
                connect: {
                    id: result.data.reporteeId,
                },
            },
            closed: false,
            reporteeCallsign: result.data.reporteeCallsign,
            reporterCallsign: result.data.reporterCallsign,
            reason: result.data.reason,
            timestamp: result.data.timestamp,
        },
        include: {
            reportee: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });

    after(() => log("CREATE", "INCIDENT_REPORT", `Submitted incident report for ${report.reportee.firstName} ${report.reportee.lastName} (${report.reportee.cid})`));

    revalidatePath('/admin/incidents');

    return {report: {id: report.id}};
}

// The only way to read a full report. The view is logged before the report is returned, so it cannot be read without a log entry.
export const viewIncident = async (id: string) => {
    await verifyPermission(isStaff);

    const incident = await prisma.incidentReport.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
            timestamp: true,
            reason: true,
            closed: true,
            reporterCallsign: true,
            reporteeCallsign: true,
            reportee: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                },
            },
            reporter: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                },
            },
        },
    });

    if (!incident) {
        return {errors: [{message: 'This incident report does not exist.'}]};
    }

    await log("VIEW", "INCIDENT_REPORT", `Viewed incident report for ${incident.reportee.firstName} ${incident.reportee.lastName} (${incident.reportee.cid}) from ${formatZuluDate(incident.timestamp)}`);

    return {incident};
}

export const closeIncident = async (id: string) => {
    await verifyPermission(isStaff);

    const {count} = await prisma.incidentReport.updateMany({
        where: {
            id,
            closed: false,
        },
        data: {
            closed: true,
        },
    });

    if (count === 0) {
        return {errors: [{message: 'This incident report is already closed.'}]};
    }

    const incident = await prisma.incidentReport.findUniqueOrThrow({
        where: {
            id,
        },
        include: {
            reporter: true,
            reportee: true,
        },
    });

    after(async () => {
        await sendIncidentReportClosedEmail(incident.reporter as User, incident.reportee as User).catch(console.error);
        await log("UPDATE", "INCIDENT_REPORT", `Closed incident report for ${incident.reportee.firstName} ${incident.reportee.lastName} (${incident.reportee.cid})`);
    });

    revalidatePath('/admin/incidents');
    revalidatePath(`/admin/incidents/${id}`);
    return {};
}

const incidentUserSelect = {
    select: {
        id: true,
        cid: true,
        firstName: true,
        lastName: true,
    },
};

export const fetchIncidents = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isStaff);

    return prisma.$transaction([
        prisma.incidentReport.count({
            where: getWhere(filter),
        }),
        prisma.incidentReport.findMany({
            orderBy: sortOrderBy(sort, ['timestamp', 'closed']),
            where: getWhere(filter),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            select: {
                id: true,
                timestamp: true,
                closed: true,
                reporter: incidentUserSelect,
                reportee: incidentUserSelect,
            },
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.IncidentReportWhereInput => {
    if (!filter || filter.value === undefined || filter.value === '') {
        return {};
    }
    switch (filter.field) {
        case 'reporter':
            return {
                reporter: userSearchWhere(filter),
            };
        case 'reportee':
            return {
                reportee: userSearchWhere(filter),
            };
        case 'closed':
            return {
                closed: filter.value === 'true',
            };
        default:
            return {};
    }
};
