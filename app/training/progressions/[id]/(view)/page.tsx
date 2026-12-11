import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {
    Card,
    CardContent,
    IconButton,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Stack,
    Tooltip,
    Typography
} from "@mui/material";
import {ArrowBack, ArrowDownward, Circle, Done} from "@mui/icons-material";
import Link from "next/link";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getLastRequiredStep} from "@/lib/training";

export default async function Page({params}: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isTrainingStaff);

    const {id} = await params;

    const trainingProgression = await prisma.trainingProgression.findUnique({
        where: {
            id,
        },
        select: {
            name: true,
            steps: {
                select: {
                    id: true,
                    optional: true,
                    lesson: {
                        select: {
                            identifier: true,
                            name: true,
                        },
                    },
                },
                orderBy: {
                    order: 'asc',
                },
            },
        },
    });

    if (!trainingProgression) {
        notFound();
    }

    const endStep = getLastRequiredStep(trainingProgression.steps);

    return (
        <Card>
            <CardContent>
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
                    <Typography variant="h5" gutterBottom>{trainingProgression.name}</Typography>
                </Stack>
                <List>
                    {trainingProgression.steps.map((step) => (
                        <ListItem key={step.id}>
                            <ListItemIcon>
                                {step.id === endStep?.id ? <Done/> : (step.optional ? <Circle/> : <ArrowDownward/>)}
                            </ListItemIcon>
                            <ListItemText primary={`${step.lesson.identifier} - ${step.lesson.name}`}/>
                        </ListItem>
                    ))}
                </List>
            </CardContent>
        </Card>
    );
}
