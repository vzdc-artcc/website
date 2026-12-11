import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import ProgressionAssignmentForm from "@/components/ProgressionAssignment/ProgressionAssignmentForm";
import prisma from "@/lib/db";
import {isStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Page() {

    await verifyPagePermission(isStaff);

    const [allUsers, allProgressions] = await Promise.all([
        getRosteredUserOptions(),
        prisma.trainingProgression.findMany({
            select: {
                id: true,
                name: true,
            },
            orderBy: {
                name: "asc",
            }
        }),
    ]);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New Progression Assignment</Typography>
                <ProgressionAssignmentForm allUsers={allUsers} allProgressions={allProgressions}/>
            </CardContent>
        </Card>
    );
}
