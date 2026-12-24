import 'server-only';

import {User} from "@/types/auth";
import prisma from "@/lib/db";
import {Prisma} from "@/generated/prisma/client";
import {revalidatePath} from "next/cache";
import {getController} from "@/actions/vatusa/controller";

// accounts are refreshed at most once every 5 minutes
export const isRecentlyRefreshed = (user: { updatedAt?: Date | null, }) =>
    !!user.updatedAt && new Date().getTime() - new Date(user.updatedAt).getTime() < 300000;

// writes the name, email and rating VATUSA has for a user
export const saveAccountData = async (userId: string, controller: { fname: string, lname: string, email: string, rating: number, }) => {
    await prisma.user.update({
        data: {
            rating: controller.rating,
            email: controller.email,
            firstName: controller.fname,
            lastName: controller.lname,
            fullName: `${controller.fname} ${controller.lname}`,
            updatedAt: new Date(),
        },
        where: {
            id: userId,
        }
    });
}

export const refreshAccountData = async (user: User, silent?: boolean,) => {

    if (isRecentlyRefreshed(user)) {
        if (silent) return;
        return 'Please wait at least 5 minutes before refreshing your account information.';
    }

    const controller = await getController(user.cid);
    if (!controller) return;
    await saveAccountData(user.id, controller);

    revalidatePath('/', "layout");
}

// the fields the controller, student and trainer selectors show. none of them are private.
export const userOptionSelect = {
    id: true,
    cid: true,
    firstName: true,
    lastName: true,
    fullName: true,
    operatingInitials: true,
    rating: true,
    roles: true,
} satisfies Prisma.UserSelect;

export type UserOption = Prisma.UserGetPayload<{ select: typeof userOptionSelect, }>;

// the fields of the profile edit form
export const profileEditSelect = {
    id: true,
    cid: true,
    fullName: true,
    rating: true,
    timezone: true,
    preferredName: true,
    bio: true,
    operatingInitials: true,
    newEventNotifications: true,
} satisfies Prisma.UserSelect;

export type ProfileEditUser = Prisma.UserGetPayload<{ select: typeof profileEditSelect, }>;

// a controller in a public form's selector
export type ControllerOption = { id: string, cid: string, firstName: string | null, lastName: string | null, };

// the signed in user's own details that the public forms show
export type FormUser = Pick<User, 'cid' | 'fullName' | 'email' | 'rating'>;

export const toFormUser = (user: User): FormUser => ({
    cid: user.cid,
    fullName: user.fullName,
    email: user.email,
    rating: user.rating,
});

export const getRosteredUserOptions = async () => {
    return prisma.user.findMany({
        where: {
            controllerStatus: {
                not: 'NONE',
            },
        },
        select: userOptionSelect,
        orderBy: {
            lastName: 'asc',
        },
    });
}

export const getTrainerOptions = async () => {
    return prisma.user.findMany({
        where: {
            roles: {
                hasSome: ['MENTOR', 'INSTRUCTOR'],
            },
        },
        select: userOptionSelect,
        orderBy: {
            lastName: 'asc',
        },
    });
}

// the trainers of the training assignment form, with how many primary and other students they already have
export const getTrainerOptionsWithStudentCounts = async () => {
    const trainers = await prisma.user.findMany({
        where: {
            controllerStatus: {
                not: 'NONE',
            },
            roles: {
                hasSome: ['MENTOR', 'INSTRUCTOR'],
            },
        },
        select: {
            ...userOptionSelect,
            _count: {
                select: {
                    trainingAssignmentPrimaryTrainer: true,
                    trainingAssignmentOtherTrainers: true,
                },
            },
        },
        orderBy: {
            lastName: 'asc',
        },
    });

    return trainers.map(({_count, ...trainer}) => ({
        ...trainer,
        primary: _count.trainingAssignmentPrimaryTrainer,
        secondary: _count.trainingAssignmentOtherTrainers,
    }));
}

export type TrainerOptionWithStudentCounts = Awaited<ReturnType<typeof getTrainerOptionsWithStudentCounts>>[number];
