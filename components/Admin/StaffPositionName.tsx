import React, {cache, Suspense} from 'react';
import {Skeleton} from "@mui/material";
import prisma from "@/lib/db";
import {StaffPosition} from "@/generated/prisma/client";

// the positions named in the section menus. they load in one query, once per request (the admin layout renders its menu twice).
const MENU_POSITIONS: StaffPosition[] = ['ATM', 'DATM', 'TA', 'EC', 'WM'];

const getMenuStaff = cache(() => prisma.user.findMany({
    where: {
        staffPositions: {
            hasSome: MENU_POSITIONS,
        },
    },
    select: {
        firstName: true,
        lastName: true,
        staffPositions: true,
    },
}));

const getStaffName = async (position: StaffPosition) => {
    const staff = (await getMenuStaff()).find((user) => user.staffPositions.includes(position));

    return staff ? `${staff.firstName} ${staff.lastName || 'N/A'}` : 'N/A';
}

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
