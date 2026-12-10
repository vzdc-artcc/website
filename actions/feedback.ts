'use server';

import {z} from "zod";
import {Feedback, FeedbackStatus, Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {sendNewFeedbackEmail} from "@/actions/mail/feedback";
import {User} from "next-auth";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {validateCaptcha} from "@/actions/captcha";

const operatorMapping: { [key: string]: keyof Prisma.IntFilter } = {
    '=': 'equals',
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

export const releaseFeedback = async (feedback: Feedback) => {
    await verifyPermission(isStaff);

    const releasedFeedback = await prisma.feedback.update({
        where: {
            id: feedback.id,
        },
        data: {
            status: "RELEASED",
            staffComments: feedback.staffComments,
            decidedAt: new Date(),
        },
        include: {
            controller: true,
        },
    });

    await sendNewFeedbackEmail(releasedFeedback.controller as User, releasedFeedback);

    await log("UPDATE", "FEEDBACK", `Released feedback for ${releasedFeedback.controller.firstName} ${releasedFeedback.controller.lastName} (${releasedFeedback.controller.cid})`);
    revalidatePath('/admin/feedback');
    revalidatePath(`/admin/feedback/${feedback.id}`);
}

export const stashFeedback = async (feedback: Feedback) => {
    await verifyPermission(isStaff);

    const stashedFeedback = await prisma.feedback.update({
        where: {
            id: feedback.id,
        },
        data: {
            status: "STASHED",
            decidedAt: new Date(),
        },
        include: {
            controller: true,
        },
    });
    await log("UPDATE", "FEEDBACK", `Stashed feedback for ${stashedFeedback.controller.firstName} ${stashedFeedback.controller.lastName} (${stashedFeedback.controller.cid})`);
    revalidatePath('/admin/feedback');
    revalidatePath(`/admin/feedback/${feedback.id}`);
}

export const fetchFeedback = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isStaff);

    const orderBy: Prisma.FeedbackOrderByWithRelationInput = {};
    if (sort.length > 0) {
        const sortField = sort[0].field as keyof Prisma.FeedbackOrderByWithRelationInput;
        orderBy[sortField] = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    return prisma.$transaction([
        prisma.feedback.count({
            where: getWhere(filter),
        }),
        prisma.feedback.findMany({
            orderBy,
            where: getWhere(filter),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            include: {
                pilot: true,
                controller: true,
            },
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.FeedbackWhereInput => {
    if (!filter) {
        return {};
    }
    switch (filter?.field) {
        case 'controller':
            return {
                controller: {
                    OR: [
                        {
                            cid: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                        {
                            fullName: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                    ],
                },
            };
        case 'pilot':
            return {
                pilot: {
                    OR: [
                        {
                            cid: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                        {
                            fullName: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            }
                        },
                    ],
                },
            };
        case 'controllerPosition':
            return {
                controllerPosition: {
                    [filter.operator]: filter.value as string,
                    mode: 'insensitive',
                },
            };
        case 'rating':
            return {
                rating: {
                    [operatorMapping[filter.operator]]: parseInt(filter.value as string) || 0,
                },
            };
        case 'status':
            return {
                status: filter.value as FeedbackStatus,
            };
        default:
            return {};
    }
};