import React from 'react';
import {Button, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {Add} from "@mui/icons-material";
import TrainingSessionTable from "@/components/TrainingSession/TrainingSessionTable";
import {isInstructorOrStaff, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    return (
        <>
            <Stack
                direction="row"
                spacing={2}
                sx={{
                    justifyContent: "space-between",
                    mb: 2
                }}>
                <Typography variant="h5">Training Sessions</Typography>
                <Link href="/training/sessions/new">
                    <Button variant="contained" size="large" startIcon={<Add/>}>New Training Session</Button>
                </Link>
            </Stack>
            <TrainingSessionTable admin isInstructor={isInstructorOrStaff(session.user)} mentorCID={session.user.cid}/>
        </>
    );

}
