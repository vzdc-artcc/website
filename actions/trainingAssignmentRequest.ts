'use server';

import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {ControllerStatus, Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {User} from "@/types/auth";
import {log} from "@/actions/lib/log";
import {sendTrainingRequestDeletedEmail} from "@/actions/mail/training";
import {z} from "zod";
import {formatZuluDate} from "@/lib/date";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";
import {lastTrainingSessionArgs, trainingUserChipSelect} from "@/lib/training";

const requestZ = z.object({
    userId: z.string().min(1, 'User ID is required.'),
    submittedTime: z.date(),
});

const revalidateRequestPaths = () => {
    revalidatePath('/training/requests/home');
    revalidatePath('/training/requests/visit');
    revalidatePath('/profile/overview');
}

export const canRequestTraining = async (userId: string) => {
    await verifyPermission((user) => isTrainingStaff(user) || user.id === userId);

    const [requestCount, assignmentCount] = await Promise.all([
        prisma.trainingAssignmentRequest.count({
            where: {
                studentId: userId,
            },
        }),
        prisma.trainingAssignment.count({
            where: {
                studentId: userId,
            },
        }),
    ]);

    return requestCount > 0 && assignmentCount === 0;
}

export const submitTrainingAssignmentRequest = async () => {
    const session = await verifyPermission();

    if (session.user.noRequestTrainingAssignments) {
        return {errors: ['You are not allowed to submit training assignment requests.']};
    }

    const existingRequest = await prisma.trainingAssignmentRequest.findUnique({
        where: {
            studentId: session.user.id,
        },
        select: {
            id: true,
        },
    });

    if (existingRequest) {
        return {errors: ['You already have a training assignment request pending.']};
    }

    const request = await prisma.trainingAssignmentRequest.create({
        data: {
            studentId: session.user.id,
            submittedAt: new Date(),
        },
    });

    await log("CREATE", "TRAINING_ASSIGNMENT_REQUEST", `Submitted training assignment request`);

    revalidateRequestPaths();

    return {request};
}

export const cancelTrainingAssignmentRequest = async (requestId: string) => {
    const session = await verifyPermission();

    if (session.user.noRequestTrainingAssignments) {
        return {errors: ['You are not allowed to cancel training assignment requests.  Please contact training staff for assistance.']};
    }

    const request = await prisma.trainingAssignmentRequest.findUnique({
        where: {
            id: requestId,
        },
    });

    if (!request) {
        return {errors: ['The training assignment request you are trying to cancel does not exist.']};
    }

    if (request.studentId !== session.user.id) {
        return {errors: ['You are not allowed to cancel this training assignment request.']};
    }

    await prisma.trainingAssignmentRequest.delete({
        where: {
            id: requestId,
        },
    });

    await log("DELETE", "TRAINING_ASSIGNMENT_REQUEST", `Cancelled training assignment request`);

    revalidateRequestPaths();

    return {request};
}

export const deleteTrainingAssignmentRequest = async (id: string) => {
    await verifyPermission(isTaOrAtaOrWm);

    const request = await prisma.trainingAssignmentRequest.delete({
        where: {
            id,
        },
        include: {
            student: true,
        }
    });

    await log("DELETE", "TRAINING_ASSIGNMENT_REQUEST", `Deleted training assignment request for ${request.student.fullName} (${request.student.cid})`);

    revalidateRequestPaths();

    after(() => sendTrainingRequestDeletedEmail(request.student as User).catch(console.error));
}

export const fetchRequests = async (
    pagination: GridPaginationModel,
    sort: GridSortModel,
    filter?: GridFilterItem,
    controllerStatus?: ControllerStatus,
) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainingAssignmentRequestOrderByWithRelationInput = {};
    if (sort.length > 0 && sort[0].field === 'submittedAt') {
        orderBy.submittedAt = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }
    if (sort.length > 0 && sort[0].field === 'rating') {
        orderBy.student = {
            rating: sort[0].sort === 'asc' ? 'asc' : 'desc',
        };
    }

    const where = getWhere(filter, controllerStatus);

    return prisma.$transaction([
        prisma.trainingAssignmentRequest.count({
            where,
        }),
        prisma.trainingAssignmentRequest.findMany({
            where,
            orderBy,
            skip: pagination.page * pagination.pageSize,
            take: pagination.pageSize,
            select: {
                id: true,
                submittedAt: true,
                student: {
                    select: {
                        ...trainingUserChipSelect,
                        trainingSessions: lastTrainingSessionArgs,
                    },
                },
                interestedTrainers: {
                    select: trainingUserChipSelect,
                },
            },
        }),
    ]);
};

const getWhere = (filter?: GridFilterItem, controllerStatus?: ControllerStatus): Prisma.TrainingAssignmentRequestWhereInput => {
    const student: Prisma.UserWhereInput[] = controllerStatus ? [{controllerStatus}] : [];

    switch (filter?.field) {
        case 'student':
            student.push(userSearchWhere(filter));
            break;
        case 'cid':
            student.push({cid: stringFilter(filter)});
            break;
        case 'interestedTrainers':
            return {
                student: {
                    AND: student,
                },
                interestedTrainers: {
                    some: userSearchWhere(filter),
                },
            };
    }

    return {
        student: {
            AND: student,
        },
    };
};

export const manualTrainingAssignmentRequest = async (userId: string, submittedTime: Date) => {
    await verifyPermission(isTrainingStaff);

    const parsed = requestZ.safeParse({userId, submittedTime});
    if (!parsed.success) {
        const errors = parsed.error.issues.map((e) => e.message);
        return {errors};
    }

    const existingRequest = await prisma.trainingAssignmentRequest.findUnique({
        where: {
            studentId: userId,
        },
        select: {
            id: true,
        },
    });

    if (existingRequest) {
        return {errors: ['This user already has a training assignment request pending.']};
    }

    const request = await prisma.trainingAssignmentRequest.create({
        data: {
            studentId: userId,
            submittedAt: submittedTime,
        },
        include: {
            student: {
                select: {
                    fullName: true,
                },
            },
        },
    });

    await log("CREATE", "TRAINING_ASSIGNMENT_REQUEST", `Manually submitted training assignment request for ${request.student.fullName} with timestamp ${formatZuluDate(submittedTime)}`);
    revalidateRequestPaths();
    return {request};
}
