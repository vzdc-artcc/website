import React from 'react';
import {Button, Card, CardContent, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import TrainingProgressionStepTable from "@/components/TrainingProgressionStep/TrainingProgressionStepTable";
import TrainingProgressionStepForm from "@/components/TrainingProgressionStep/TrainingProgressionStepForm";
import Link from "next/link";
import {ArrowBack, Reorder} from "@mui/icons-material";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page({params}: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isStaff);

    const {id} = await params;

    const [trainingProgression, allLessons] = await Promise.all([
        prisma.trainingProgression.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                name: true,
            },
        }),
        prisma.lesson.findMany({
            select: {
                id: true,
                identifier: true,
                name: true,
            },
            orderBy: {
                identifier: 'asc',
            },
        }),
    ]);

    if (!trainingProgression) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Stack direction={{xs: 'column', md: 'row',}} sx={{
                    justifyContent: "space-between"
                }}>
                    <Stack direction="row" spacing={2} sx={{
                        alignItems: "center"
                    }}>
                        <Link href={`/training/progressions/`}
                              style={{color: 'inherit',}}>
                            <Tooltip title="Go Back">
                                <IconButton color="inherit">
                                    <ArrowBack fontSize="large"/>
                                </IconButton>
                            </Tooltip>
                        </Link>
                        <Typography variant="h5" gutterBottom>{trainingProgression.name} - Progression Steps</Typography>
                    </Stack>
                    <Link href={`/training/progressions/${trainingProgression.id}/edit/steps/order`}
                          style={{color: 'inherit',}}>
                        <Button variant="outlined" color="inherit" size="small" startIcon={<Reorder/>}
                                sx={{mr: 1,}}>Order</Button>
                    </Link>
                </Stack>
                <TrainingProgressionStepTable progressionId={trainingProgression.id} allLessons={allLessons}/>
                <Card sx={{mt: 4}} variant="outlined">
                    <CardContent>
                        <Typography variant="h6" gutterBottom>New Progression Step</Typography>
                        <TrainingProgressionStepForm allLessons={allLessons} progressionId={trainingProgression.id}/>
                    </CardContent>
                </Card>
            </CardContent>
        </Card>
    );
}