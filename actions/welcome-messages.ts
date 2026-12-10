'use server';

import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {isStaff, verifyPermission} from "@/lib/permissions";

export const updateWelcomeMessages = async (home: string, visitor: string) => {
    await verifyPermission(isStaff);

    await prisma.welcomeMessages.deleteMany();
    await prisma.welcomeMessages.create({
        data: {
            homeText: home,
            visitorText: visitor
        }
    });

    await log('UPDATE', 'WELCOME_MESSAGES', 'Updated welcome messages');
}

export const fetchWelcomeMessages = async () => {
    return prisma.welcomeMessages.findFirst();
}