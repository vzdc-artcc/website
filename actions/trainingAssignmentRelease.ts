'use server';

import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {sendReleaseRequestApprovedEmail} from "@/actions/mail/training";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {userSearchWhere} from "@/lib/dataGrid";
import {trainingUserChipSelect} from "@/lib/training";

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

    const session = await verifyPermission();

    const releaseRequest = await prisma.trainerReleaseRequest.findUnique({
        where: {
            id: releaseId,
        },
        select: {
            studentId: true,
        },
    });

    if (!releaseRequest || (releaseRequest.studentId !== session.user.id && !isTaOrAtaOrWm(session.user))) {
        throw new Error('You do not have permission to cancel this release request.');
    }

    await prisma.trainerReleaseRequest.delete({
        where: {
            id: releaseId,
        },
    });

    await log("DELETE", "TRAINER_RELEASE_REQUEST", 'Cancelled release request');

    revalidatePath('/training/releases');
    revalidatePath('/profile/overview');
}

export const fetchTrainerReleases = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainerReleaseRequestOrderByWithRelationInput = {};
    if (sort.length > 0 && sort[0].field === 'submittedAt') {
        orderBy.submittedAt = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    const where: Prisma.TrainerReleaseRequestWhereInput = filter?.field === 'student' ? {
        student: userSearchWhere(filter),
    } : {};

    return prisma.$transaction([
        prisma.trainerReleaseRequest.count({where}),
        prisma.trainerReleaseRequest.findMany({
            orderBy,
            select: {
                id: true,
                submittedAt: true,
                student: {
                    select: trainingUserChipSelect,
                },
            },
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
};

export const approveReleaseRequest = async (studentId: string) => {

    await verifyPermission(isTaOrAtaOrWm);

    const [assignment, release] = await prisma.$transaction([
        prisma.trainingAssignment.delete({
            where: {
                studentId,
            },
            include: {
                primaryTrainer: true,
                otherTrainers: true,
            }
        }),
        prisma.trainerReleaseRequest.delete({
            where: {
                studentId,
            },
            include: {
                student: true,
            }
        }),
    ]);

    await log("DELETE", "TRAINING_ASSIGNMENT", `Released trainers for student ${release.student.fullName} (${release.student.cid})`);

    after(() => sendReleaseRequestApprovedEmail(release.student as User, [assignment.primaryTrainer as User, ...assignment.otherTrainers as User[]]).catch(console.error));
    revalidatePath('/training/releases');
    revalidatePath('/training/assignments');
    revalidatePath('/training/your-students');
    revalidatePath('/profile/overview');
}

export const deleteTrainingRelease = async (studentId: string) => {
    await verifyPermission(isTaOrAtaOrWm);

    const release = await prisma.trainerReleaseRequest.delete({
        where: {
            studentId,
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

    await log("DELETE", "TRAINER_RELEASE_REQUEST", `Deleted release request for ${release.student.fullName} (${release.student.cid})`);

    revalidatePath('/training/releases');
    revalidatePath('/profile/overview');
}
