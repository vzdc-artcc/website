import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainingProgressionForm from "@/components/TrainingProgression/TrainingProgressionForm";
import prisma from "@/lib/db";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    await verifyPagePermission(isStaff);

    const allProgressions = await prisma.trainingProgression.findMany({
        select: {
            id: true,
            name: true,
        },
        orderBy: {
            name: 'asc',
        },
    });

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New Training Progression</Typography>
                <TrainingProgressionForm allProgressions={allProgressions}/>
            </CardContent>
        </Card>
    );
}
