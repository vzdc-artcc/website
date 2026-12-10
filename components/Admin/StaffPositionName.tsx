import React, {cache, Suspense} from 'react';
import {Skeleton} from "@mui/material";
import prisma from "@/lib/db";
import {StaffPosition} from "@/generated/prisma/client";

// the admin layout renders the menu twice (drawer and permanent sidebar), so each name is loaded once per request
const getStaffName = cache(async (position: StaffPosition) => {
    const staff = await prisma.user.findFirst({
        where: {
            staffPositions: {
                has: position,
            },
        },
        select: {
            firstName: true,
            lastName: true,
        },
    });

    return staff ? `${staff.firstName} ${staff.lastName || 'N/A'}` : 'N/A';
});

async function StaffPositionNameText({position}: { position: StaffPosition, }) {
    return `${position}: ${await getStaffName(position)}`;
}

// a menu subheading with the name of the controller in a staff position, which streams in after the menu
export default function StaffPositionName({position}: { position: StaffPosition, }) {
    return (
        <Suspense fallback={<Skeleton width={140}/>}>
            <StaffPositionNameText position={position}/>
        </Suspense>
    );
}
