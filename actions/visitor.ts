'use server';

import {Prisma, VisitorApplicationStatus} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {User} from "@/types/auth";
import {addVatusaVisitor} from "@/actions/vatusa/roster";
import {sendVisitorApplicationAcceptedEmail, sendVisitorApplicationRejectedEmail} from "@/actions/mail/visitor";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {sendProgressionAssignedEmail} from "@/actions/mail/progression";
import {formatZuluDate} from "@/lib/date";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {sortOrderBy, stringFilter} from "@/lib/dataGrid";

const DEV_MODE = process.env.NODE_ENV === "development";

export const addVisitingApplication = async (formData: FormData) => {
    const session = await verifyPermission((user) => user.controllerStatus === "NONE" && (DEV_MODE || user.rating >= 4));

    const visitorZ = z.object({
        userId: z.string(),
        homeFacility: z.string().trim().min(1, "Home ARTCC is required"),
        whyVisit: z.string().trim().min(1, "Reason for visiting is required"),
        meetUsaReqs: z.boolean().refine((val) => val, "You must meet the VATUSA visiting requirements"),
        meetZdcReqs: z.boolean().refine((val) => val, "You must agree to our visiting policy"),
        goodStanding: z.boolean().refine((val) => val, "You must be in good standing with your home ARTCC"),
        notRealWorld: z.boolean().refine((val) => val, "You must understand that we are not the real world FAA nor do we have any affiliation with them"),
    });

    const result = visitorZ.safeParse({
        userId: session.user.id,
        homeFacility: formData.get("homeFacility"),
        whyVisit: formData.get("whyVisit"),
        meetUsaReqs: formData.get("meetUsaReqs") === 'on',
        meetZdcReqs: formData.get("meetZdcReqs") === 'on',
        goodStanding: formData.get("goodStanding") === 'on',
        notRealWorld: formData.get("notRealWorld") === 'on',
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const [existing, lastRejected] = await Promise.all([
        prisma.visitorApplication.findFirst({
            where: {
                userId: result.data.userId,
                status: "PENDING",
            },
            select: {
                id: true,
            },
        }),
        prisma.visitorApplication.findFirst({
            where: {
                userId: result.data.userId,
                status: "DENIED",
            },
            select: {
                decidedAt: true,
                reasonForDenial: true,
            },
        }),
    ]);

    if (existing) {
        return {errors: [{message: "You already have a pending visitor application"},]};
    }

    const [, application] = await prisma.$transaction([
        prisma.visitorApplication.deleteMany({
            where: {
                userId: result.data.userId,
            },
        }),
        prisma.visitorApplication.create({
            data: {
                homeFacility: result.data.homeFacility,
                whyVisit: result.data.whyVisit + (lastRejected ? `\n\nAUTOMATIC NOTE: This user previously had a visitor application rejected on ${formatZuluDate(lastRejected.decidedAt || new Date())}.\nREASON: ${lastRejected.reasonForDenial})\nThe previous application has been deleted to accommodate this one.` : ''),
                user: {
                    connect: {
                        id: result.data.userId,
                    }
                },
                status: "PENDING",
                submittedAt: new Date(),
            },
        }),
    ]);

    revalidatePath('/admin/visitor-applications');
    revalidatePath('/visitor/new');
    return {application};
}

const revalidateVisitorPaths = (applicationId: string) => {
    revalidatePath('/admin/visitor-applications');
    revalidatePath(`/admin/visitor-applications/${applicationId}`);
    revalidatePath('/visitor/new');
}

// the application is decided once, and the applicant is the user of the application in the database
const getPendingApplication = async (applicationId: string) => {
    const application = await prisma.visitorApplication.findUniqueOrThrow({
        where: {
            id: applicationId,
        },
        include: {
            user: true,
        },
    });

    if (application.status !== "PENDING") {
        throw new Error('This visitor application was already decided.');
    }

    return application;
}

export const addVisitor = async (applicationId: string) => {
    await verifyPermission(isStaff);

    const [{user, ...application}, visitorProgression] = await Promise.all([
        getPendingApplication(applicationId),
        prisma.trainingProgression.findFirst({
            where: {
                autoAssignNewVisitor: true,
            },
        }),
    ]);

    await prisma.$transaction([
        prisma.user.update({
            where: {
                id: user.id,
            },
            data: {
                controllerStatus: "VISITOR",
                showWelcomeMessage: true,
                trainingProgressionId: visitorProgression?.id,
            },
        }),
        prisma.visitorApplication.update({
            where: {
                id: application.id,
            },
            data: {
                status: "APPROVED",
                decidedAt: new Date(),
            },
        }),
    ]);

    after(async () => {
        const results = await Promise.allSettled([
            log("UPDATE", "VISITOR_APPLICATION", `Approved visitor application for ${user.fullName} (${user.cid})`),
            addVatusaVisitor(user.cid).then((ok) => {
                if (!ok) throw new Error(`Could not add ${user.cid} to the VATUSA visiting roster.`);
            }),
            sendVisitorApplicationAcceptedEmail(user as User),
            visitorProgression && sendProgressionAssignedEmail(user as User, visitorProgression),
        ]);
        results.filter((result) => result.status === 'rejected').forEach((result) => console.error(result.reason));
    });

    revalidatePath('/controllers/roster', 'layout');
    revalidateVisitorPaths(application.id);
}

export const rejectVisitor = async (applicationId: string, reasonForDenial: string) => {
    await verifyPermission(isStaff);

    const {user} = await getPendingApplication(applicationId);

    const application = await prisma.visitorApplication.update({
        where: {
            id: applicationId,
        },
        data: {
            status: "DENIED",
            decidedAt: new Date(),
            reasonForDenial,
        },
    });

    after(async () => {
        await Promise.all([
            sendVisitorApplicationRejectedEmail(user as User, application),
            log("UPDATE", "VISITOR_APPLICATION", `Rejected visitor application for ${user.fullName} (${user.cid})`),
        ]).catch(console.error);
    });

    revalidateVisitorPaths(applicationId);
}

export const fetchVisitorApplications = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isStaff);

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.visitorApplication.count({
            where,
        }),
        prisma.visitorApplication.findMany({
            orderBy: sortOrderBy(sort, ['submittedAt', 'homeFacility', 'status']),
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            include: {
                user: {
                    select: {
                        id: true,
                        cid: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
            },
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.VisitorApplicationWhereInput => {
    if (!filter?.value) {
        return {};
    }
    switch (filter.field) {
        case 'user':
            return {
                user: {
                    fullName: stringFilter(filter),
                },
            };
        case 'email':
            return {
                user: {
                    email: stringFilter(filter),
                },
            };
        case 'cid':
            return {
                user: {
                    cid: stringFilter(filter),
                },
            };
        case 'homeFacility':
            return {
                homeFacility: stringFilter(filter),
            };
        case 'status':
            return {
                status: filter.value as VisitorApplicationStatus,
            };
        default:
            return {};
    }
};
