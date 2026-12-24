'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {
    sendTrainingAssignmentDeletedEmail,
    sendTrainingAssignmentUpdatedEmail,
    sendTrainingRequestFulfilledEmail
} from "@/actions/mail/training";
import {User} from "@/types/auth";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {stringFilter, userSearchWhere} from "@/lib/dataGrid";
import {lastTrainingSessionArgs, trainingUserChipSelect} from "@/lib/training";
import {requestTimeout} from "@/lib/timeout";

const BOT_API_BASE_URL = process.env.BOT_API_BASE_URL || 'http://localhost:5500';
const BOT_API_SECRET_KEY = process.env.BOT_API_SECRET_KEY || '1234';
const {DISCORD_GUILD_ID} = process.env;

// the emails and the discord bot need the full users, this is never sent to the browser
const assignmentInclude = {
    student: true,
    primaryTrainer: true,
    otherTrainers: true,
} satisfies Prisma.TrainingAssignmentInclude;

const assignmentZ = z.object({
    id: z.string().optional(),
    trainingRequestId: z.string().optional(),
    student: z.string().trim().min(1, 'Student is required'),
    primaryTrainer: z.string().trim().min(1, 'Primary trainer is required'),
    otherTrainers: z.array(z.string().trim().min(1, 'Other trainer(s) are required.')).min(1, 'At least one additional trainer is required'),
}).refine((data) => !data.otherTrainers.includes(data.primaryTrainer), {
    error: 'Primary trainer cannot be selected as an additional trainer.',
    path: ['otherTrainers'],
});

const revalidateAssignmentPaths = (id?: string) => {
    revalidatePath('/training/assignments');
    if (id) {
        revalidatePath(`/training/assignments/${id}`);
    }
    revalidatePath('/training/your-students');
    revalidatePath('/profile/overview');
}

export const createDiscordTrainingChannel = async (assignmentId: string) => {
    await verifyPermission(isTaOrAtaOrWm);

    const assignment = await prisma.trainingAssignment.findUnique({
        where: {
            id: assignmentId,
        },
        include: assignmentInclude,
    });

    if (!assignment) {
        return false;
    }

    const {student, primaryTrainer, otherTrainers} = assignment;

    try {
        const res = await fetch(`${BOT_API_BASE_URL}/create_training_channel`, {
            signal: requestTimeout(),
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': `${BOT_API_SECRET_KEY}`,
            },
            body: JSON.stringify({
                guild_id: DISCORD_GUILD_ID,
                student,
                primaryTrainer,
                otherTrainers,
            }),
        });

        if (res.ok) {
            await log("CREATE", "DISCORD_CHANNEL_UPDATE", `Created Discord training channel for ${student.fullName} (${student.cid}) with primary trainer ${primaryTrainer.fullName} (${primaryTrainer.cid}) and other trainers ${otherTrainers.map(t => `${t.fullName} (${t.cid})`).join(', ')}`);
            return true;
        }

        return false;
    } catch (error) {
        console.error("Error creating Discord training channel:", error);
        return false;
    }
}

export const updateInterest = async (requestId: string, interested: boolean) => {
    const session = await verifyPermission(isTrainingStaff);

    const request = await prisma.trainingAssignmentRequest.update({
        where: {
            id: requestId,
        },
        data: {
            interestedTrainers: interested ? {
                connect: {
                    id: session.user.id,
                },
            } : {
                disconnect: {
                    id: session.user.id,
                },
            },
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

    await log("UPDATE", "TRAINING_ASSIGNMENT_REQUEST", `${interested ? 'Expressed' : 'Removed'} interest for ${request.student.fullName}'s (${request.student.cid}) training request`);

    revalidatePath(`/training/requests/${requestId}`);
    revalidatePath('/training/requests/home');
    revalidatePath('/training/requests/visit');
}

export const deleteTrainingAssignment = async (id: string) => {
    await verifyPermission(isTaOrAtaOrWm);

    const assignment = await prisma.trainingAssignment.delete({
        where: {
            id,
        },
        include: assignmentInclude,
    });

    await log("DELETE", "TRAINING_ASSIGNMENT", `Deleted training assignment for ${assignment.student.fullName} (${assignment.student.cid})`);

    after(() => sendTrainingAssignmentDeletedEmail(assignment.student as User, [assignment.primaryTrainer as User, ...assignment.otherTrainers as User[]]).catch(console.error));
    revalidateAssignmentPaths();
}

export const saveTrainingAssignment = async (formData: FormData) => {
    await verifyPermission(isTaOrAtaOrWm);

    const result = assignmentZ.safeParse({
        id: formData.get('id'),
        trainingRequestId: formData.get('trainingRequestId'),
        student: formData.get('student'),
        primaryTrainer: formData.get('primaryTrainer'),
        otherTrainers: (formData.get('otherTrainers') as string || '').split(','),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {id, trainingRequestId, student, primaryTrainer, otherTrainers} = result.data;

    const oldAssignment = id ? await prisma.trainingAssignment.findUnique({
        where: {
            id,
        },
        include: {
            primaryTrainer: true,
            otherTrainers: true,
        },
    }) : null;

    const assignment = await prisma.$transaction(async (tx) => {
        const assignment = await tx.trainingAssignment.upsert({
            where: {
                id: id || '',
            },
            create: {
                student: {
                    connect: {
                        id: student,
                    },
                },
                primaryTrainer: {
                    connect: {
                        id: primaryTrainer,
                    },
                },
                otherTrainers: {
                    connect: otherTrainers.map((ot) => ({id: ot})),
                },
            },
            update: {
                primaryTrainer: {
                    connect: {
                        id: primaryTrainer,
                    },
                },
                otherTrainers: {
                    set: otherTrainers.map((ot) => ({id: ot})),
                },
            },
            include: assignmentInclude,
        });

        if (trainingRequestId) {
            await tx.trainingAssignmentRequest.delete({
                where: {
                    id: trainingRequestId,
                },
            });
        }

        return assignment;
    });

    if (oldAssignment) {
        const oldTrainers = [oldAssignment.primaryTrainer, ...oldAssignment.otherTrainers];
        const newTrainerIds = [primaryTrainer, ...otherTrainers];

        const removedTrainers = oldTrainers.filter((trainer) => !newTrainerIds.includes(trainer.id));
        const addedTrainers = assignment.otherTrainers.filter((trainer) => !oldTrainers.some((t) => t.id === trainer.id));

        await log("UPDATE", "TRAINING_ASSIGNMENT", `Updated training assignment for ${assignment.student.fullName} (${assignment.student.cid})`);
        after(() => sendTrainingAssignmentUpdatedEmail(
            assignment.student as User,
            assignment.primaryTrainer as User,
            removedTrainers as User[],
            addedTrainers as User[],
            oldAssignment.primaryTrainerId !== assignment.primaryTrainerId,
        ).catch(console.error));
    } else {
        await log("CREATE", "TRAINING_ASSIGNMENT", `Created training assignment for ${assignment.student.fullName} (${assignment.student.cid})`);
        after(() => sendTrainingRequestFulfilledEmail(assignment.student as User, assignment.primaryTrainer as User, assignment.otherTrainers as User[]).catch(console.error));
    }

    revalidateAssignmentPaths(assignment.id);
    if (trainingRequestId) {
        revalidatePath('/training/requests/home');
        revalidatePath('/training/requests/visit');
    }

    return {assignment: {id: assignment.id}};
}

export const fetchTrainingAssignments = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.TrainingAssignmentOrderByWithRelationInput = {};
    if (sort.length > 0 && sort[0].field === 'rating') {
        orderBy.student = {
            rating: sort[0].sort === 'asc' ? 'asc' : 'desc',
        };
    }

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.trainingAssignment.count({where}),
        prisma.trainingAssignment.findMany({
            orderBy,
            select: {
                id: true,
                student: {
                    select: {
                        ...trainingUserChipSelect,
                        trainingAppointmentStudent: {
                            orderBy: {
                                start: 'asc',
                            },
                            where: {
                                start: {
                                    gte: new Date(),
                                }
                            },
                            select: {
                                start: true,
                                trainer: {
                                    select: {
                                        fullName: true,
                                    },
                                },
                                lessons: {
                                    select: {
                                        identifier: true,
                                    }
                                },
                            },
                            take: 1,
                        },
                        trainingSessions: lastTrainingSessionArgs,
                    },
                },
                primaryTrainer: {
                    select: trainingUserChipSelect,
                },
                otherTrainers: {
                    select: trainingUserChipSelect,
                },
            },
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
};

const getWhere = (filter?: GridFilterItem): Prisma.TrainingAssignmentWhereInput => {
    switch (filter?.field) {
        case 'student':
            return {
                student: userSearchWhere(filter),
            };
        case 'cid':
            return {
                student: {
                    cid: stringFilter(filter),
                },
            };
        case 'primaryTrainer':
            return {
                primaryTrainer: userSearchWhere(filter),
            };
        case 'otherTrainers':
            return {
                otherTrainers: {
                    some: userSearchWhere(filter),
                },
            };
        default:
            return {};
    }
};
