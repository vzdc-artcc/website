'use server';

import {z} from "zod";
import {FeedbackStatus, Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {sendNewFeedbackEmail} from "@/actions/mail/feedback";
import {User} from "@/types/auth";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {validateCaptcha} from "@/actions/captcha";
import {after} from "next/server";
import {sortOrderBy, stringFilter, userSearchWhere} from "@/lib/dataGrid";

const operatorMapping: { [key: string]: keyof Prisma.IntFilter } = {
    '=': 'equals',
    '!=': 'not',
    '<': 'lt',
    '>': 'gt',
    '<=': 'lte',
    '>=': 'gte',
};

export const submitFeedback = async (formData: FormData) => {
    const session = await verifyPermission();

    if (!(await validateCaptcha(formData.get('recaptchaToken') as string))) {
        return {errors: [{message: "Recaptcha validation failed"}]};
    }

    const feedbackZ = z.object({
        pilotId: z.string().min(1),
        pilotCallsign: z.string().trim().min(1),
        controllerId: z.string().trim().min(1),
        controllerPosition: z.string().min(1),
        rating: z.number({
            error: (issue) => issue.input === undefined ? 'Rating is required' : 'Rating is required'
        }),
        comments: z.string().trim(),
    });

    const result = feedbackZ.safeParse({
        pilotId: session.user.id,
        pilotCallsign: formData.get('pilotCallsign') as string,
        controllerId: formData.get('controllerId') as string,
        controllerPosition: formData.get('controllerPosition') as string,
        rating: parseInt(formData.get('rating') as string),
        comments: formData.get('comments') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    if (result.data.pilotId === result.data.controllerId) {
        return {errors: [{message: "You cannot submit feedback for yourself."}]};
    }

    const feedback = await prisma.feedback.create({
        data: {
            pilot: {
                connect: {
                    id: result.data.pilotId,
                },
            },
            pilotCallsign: result.data.pilotCallsign,
            controller: {
                connect: {
                    id: result.data.controllerId,
                },
            },
            controllerPosition: result.data.controllerPosition,
            rating: result.data.rating,
            comments: result.data.comments,
            submittedAt: new Date(),
            status: "PENDING",
        },
    });
    revalidatePath('/admin/feedback');
    return {feedback};
}

const decideFeedback = async (id: string, status: "RELEASED" | "STASHED", staffComments: string) => {
    await verifyPermission(isStaff);

    // feedback that already has this status is left alone, so releasing twice does not email the controller twice
    const {count} = await prisma.feedback.updateMany({
        where: {
            id,
            status: {
                not: status,
            },
        },
        data: {
            status,
            staffComments: staffComments.trim() || null,
            decidedAt: new Date(),
        },
    });

    if (count === 0) {
        return {errors: [{message: `This feedback is already ${status.toLowerCase()}.`}]};
    }

    const feedback = await prisma.feedback.findUniqueOrThrow({
        where: {
            id,
        },
        include: {
            controller: true,
        },
    });

    after(async () => {
        if (status === "RELEASED") {
            await sendNewFeedbackEmail(feedback.controller as User, feedback).catch(console.error);
        }
        await log("UPDATE", "FEEDBACK", `${status === "RELEASED" ? 'Released' : 'Stashed'} feedback for ${feedback.controller.firstName} ${feedback.controller.lastName} (${feedback.controller.cid})`);
    });

    revalidatePath('/admin/feedback');
    revalidatePath(`/admin/feedback/${id}`);
    revalidatePath('/profile/feedback');
    return {};
}

export const releaseFeedback = async (id: string, staffComments: string) => decideFeedback(id, "RELEASED", staffComments);

export const stashFeedback = async (id: string, staffComments: string) => {
    if (!staffComments.trim()) {
        return {errors: [{message: "Staff comments are required when stashing feedback"}]};
    }

    return decideFeedback(id, "STASHED", staffComments);
}

const feedbackUserSelect = {
    select: {
        id: true,
        cid: true,
        firstName: true,
        lastName: true,
    },
};

export const fetchFeedback = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isStaff);

    return prisma.$transaction([
        prisma.feedback.count({
            where: getWhere(filter),
        }),
        prisma.feedback.findMany({
            orderBy: sortOrderBy(sort, ['submittedAt', 'controllerPosition', 'rating', 'status']),
            where: getWhere(filter),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            select: {
                id: true,
                submittedAt: true,
                controllerPosition: true,
                rating: true,
                status: true,
                pilot: feedbackUserSelect,
                controller: feedbackUserSelect,
            },
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.FeedbackWhereInput => {
    if (!filter || filter.value === undefined || filter.value === '') {
        return {};
    }
    switch (filter.field) {
        case 'controller':
            return {
                controller: userSearchWhere(filter),
            };
        case 'pilot':
            return {
                pilot: userSearchWhere(filter),
            };
        case 'controllerPosition':
            return {
                controllerPosition: stringFilter(filter),
            };
        case 'rating': {
            const rating = parseInt(filter.value as string) || 0;
            const operator = operatorMapping[filter.operator];
            if (!operator) {
                return {};
            }
            return {
                rating: operator === 'not' ? {not: rating} : {[operator]: rating},
            };
        }
        case 'status':
            return {
                status: filter.value as FeedbackStatus,
            };
        default:
            return {};
    }
};
