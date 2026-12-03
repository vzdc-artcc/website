'use server';

import prisma from "@/lib/db";

export const getSeniorStaff = async () => {
    const atm = await prisma.user.findFirst({
        where: {
            staffPositions: {
                has: "ATM",
            },
        },
        select: {
            fullName: true,
        },
    });

    const datm = await prisma.user.findFirst({
        where: {
            staffPositions: {
                has: "DATM",
            },
        },
        select: {
            fullName: true,
        },
    });

    const ta = await prisma.user.findFirst({
        where: {
            staffPositions: {
                has: "TA",
            },
        },
        select: {
            fullName: true,
        },
    });

    return {
        atm: atm?.fullName || null,
        datm: datm?.fullName || null,
        ta: ta?.fullName || null,
    };
}