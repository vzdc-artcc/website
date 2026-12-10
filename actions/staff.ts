'use server';

import prisma from "@/lib/db";
import {verifyPermission} from "@/lib/permissions";

export const getSeniorStaff = async () => {
    await verifyPermission();

    const staff = await prisma.user.findMany({
        where: {
            staffPositions: {
                hasSome: ["ATM", "DATM", "TA"],
            },
        },
        select: {
            fullName: true,
            staffPositions: true,
        },
    });

    const getName = (position: "ATM" | "DATM" | "TA") => staff.find((user) => user.staffPositions.includes(position))?.fullName || null;

    return {
        atm: getName("ATM"),
        datm: getName("DATM"),
        ta: getName("TA"),
    };
}
