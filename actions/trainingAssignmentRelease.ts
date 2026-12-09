'use server';

import prisma from "@/lib/db";
import {getServerSession, User} from "next-auth";
import {authOptions} from "@/auth/auth";
import {log} from "@/actions/log";
import {revalidatePath} from "next/cache";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {sendReleaseRequestApprovedEmail} from "@/actions/mail/training";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPermission} from "@/lib/permissions";

export const releaseTrainingAssignment = async (studentId?: string) => {

    // only trainers can request a release on behalf of a student
    const session = await verifyPermission((user) => !studentId || isTrainingStaff(user));

    const releaseRequest = await prisma.trainerReleaseRequest.findUnique({
        where: {
            studentId: studentId || session.user.id,
        },
        select: {
            id: true,
        },
    });

    if (releaseRequest) {
        return 'There is already a release request active.';
    }

    const release = await prisma.trainerReleaseRequest.create({
        data: {
            studentId: studentId || session.user.id,
            submittedAt: new Date(),
        },
        include: {
            student: {
                select: {
                    fullName: true,
                    cid: true,
                },
            },
        },
    });

    if (!studentId) {
        await log("CREATE", "TRAINER_RELEASE_REQUEST", 'Requested to release trainers');
    } else {
        await log("CREATE", "TRAINER_RELEASE_REQUEST", `Requested to release student ${release.student.fullName} (${release.student.cid})`);
    }

    revalidatePath('/training/releases');
    revalidatePath('/profile/overview');

    return release;
}

export const cancelReleaseRequest = async (releaseId: string,) => {

    const session = await getServerSession(authOptions);

    if (!session) {
        throw new Error('You must be logged in to cancel your release request.');
    }

    const releaseRequest = await prisma.trainerReleaseRequest.findUnique({
        where: {
            id: releaseId,
        },
    });

    if (releaseRequest?.studentId !== session.user.id && !isTaOrAtaOrWm(session.user)) {
        throw new Error('You do not have permission to cancel this release request.');
    }

    await prisma.trainerReleaseRequest.delete({
        where: {
            id: releaseId,
        },
    });

    await log("DELETE", "TRAINER_RELEASE_REQUEST", 'Cancelled release request');

    revalidatePath('/training/releases');
}

export const fetchTrainerReleases = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainerReleaseRequestOrderByWithRelationInput = {};
    if (sort.length > 0 && sort[0].field === 'submittedAt') {
        orderBy.submittedAt = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.trainerReleaseRequest.count({where}),
        prisma.trainerReleaseRequest.findMany({
            orderBy,
            include: {
                student: true,
            },
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
};

const getWhere = (filter?: GridFilterItem): Prisma.TrainerReleaseRequestWhereInput => {
    if (!filter) {
        return {};
    }

    switch (filter.field) {
        case 'student':
            return {
                student: {
                    OR: [
                        {
                            cid: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            },
                        },
                        {
                            fullName: {
                                [filter.operator]: filter.value as string,
                                mode: 'insensitive',
                            },
                        },
                    ],
                },
            };
        default:
            return {};
    }
};

export const approveReleaseRequest = async (studentId: string) => {

    await verifyPermission(isTaOrAtaOrWm);

    const assignment = await prisma.trainingAssignment.delete({
        where: {
            studentId,
        },
        include: {
            primaryTrainer: true,
            otherTrainers: true,
        }
    });

    const release = await prisma.trainerReleaseRequest.delete({
        where: {
            studentId: studentId,
        },
        include: {
            student: true,
        }
    });

    await log("DELETE", "TRAINING_ASSIGNMENT", `Released trainers for student ${release.student.fullName} (${release.student.cid})`);

    sendReleaseRequestApprovedEmail(release.student as User, [assignment.primaryTrainer as User, ...assignment.otherTrainers as User[]]).then();
    revalidatePath('/training/releases');
}

export const deleteTrainingRelease = async (studentId: string) => {
    await verifyPermission(isTaOrAtaOrWm);

    const release = await prisma.trainerReleaseRequest.delete({
        where: {
            studentId,
        },
        include: {
            student: true,
        },
    });

    await log("DELETE", "TRAINER_RELEASE_REQUEST", `Deleted release request for ${release.student.fullName} (${release.student.cid})`);

    revalidatePath('/training/releases');
}