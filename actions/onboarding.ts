'use server';

import prisma from "@/lib/db";
import {verifyPermission} from "@/lib/permissions";

// onboarding is always for the current user

export const fetchOnboardingState = async () => {
    const session = await verifyPermission();

    const onboarding = await prisma.onboarding.upsert({
        where: {
            userId: session.user.id,
        },
        create: {
            userId: session.user.id,
            step: 0,
        },
        update: {},
    });

    return onboarding.step;
}

export const updateOnboardingStep = async (step: number) => {
    const session = await verifyPermission();

    await prisma.onboarding.update({
        where: {
            userId: session.user.id,
        },
        data: {
            step,
        }
    });

    return step;
}

export const completeOnboarding = async () => {
    const session = await verifyPermission();

    await prisma.$transaction([
        prisma.onboarding.delete({
            where: {
                userId: session.user.id,
            },
        }),
        prisma.user.update({
            where: {
                id: session.user.id,
            },
            data: {
                showWelcomeMessage: false,
            }
        }),
    ]);

    return true;
}
