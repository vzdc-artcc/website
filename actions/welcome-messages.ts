'use server';

import prisma from "@/lib/db";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {isStaff, verifyPermission} from "@/lib/permissions";

// there is only one row of welcome messages, so it is replaced
export const updateWelcomeMessages = async (home: string, visitor: string) => {
    await verifyPermission(isStaff);

    await prisma.$transaction([
        prisma.welcomeMessages.deleteMany(),
        prisma.welcomeMessages.create({
            data: {
                homeText: home,
                visitorText: visitor
            }
        }),
    ]);

    after(() => log('UPDATE', 'WELCOME_MESSAGES', 'Updated welcome messages'));
}

// shown to new controllers during onboarding
export const fetchWelcomeMessages = async () => {
    await verifyPermission();

    return prisma.welcomeMessages.findFirst();
}
