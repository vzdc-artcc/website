import React from 'react';
import TrainingSessionTable from '@/components/TrainingSession/TrainingSessionTable';
import prisma from '@/lib/db';
import {Box, Typography} from "@mui/material";
import {notFound} from "next/navigation";
import {isInstructorOrStaff, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ cid: string, }>, }) {
    const session = await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const controller = await prisma.user.findUnique({
        where: {
            cid: params.cid,
        },
        select: {
            id: true,
        },
    });

    if (!controller) {
        notFound();
    }

    return (
        <Box>
            <Typography variant="h5" sx={{mb: 1,}}>Training Sessions</Typography>
            <TrainingSessionTable admin isInstructor={isInstructorOrStaff(session.user)} mentorCID={session.user.cid}
                                  onlyUserId={controller.id}/>
        </Box>
    );
}
