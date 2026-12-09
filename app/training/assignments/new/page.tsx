import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainingAssignmentForm from "@/components/TrainingAssignment/TrainingAssignmentForm";
import prisma from "@/lib/db";
import {User} from "next-auth";
import {permanentRedirect} from "next/navigation";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    if (!session || (!session.user.staffPositions.includes("TA") && !session.user.staffPositions.includes("ATA"))) {
        permanentRedirect('/training/assignments');
    }

    const allUsers = await prisma.user.findMany({
        where: {
            controllerStatus: {
                not: 'NONE',
            },
        },
    });

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>New Training Assignment</Typography>
                <TrainingAssignmentForm allUsers={allUsers as User[]}/>
            </CardContent>
        </Card>
    );
}