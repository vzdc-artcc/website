import React from 'react';
import prisma from "@/lib/db";
import {Card, CardContent, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import {notFound} from "next/navigation";
import OrderList from "@/components/Order/OrderList";
import {updateTrainingProgressionStepOrder} from "@/actions/trainingProgressionStep";
import Link from "next/link";
import {ArrowBack} from "@mui/icons-material";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page({params}: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isStaff);

    const {id} = await params;

    const progression = await prisma.trainingProgression.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
            name: true,
            steps: {
                select: {
                    id: true,
                    order: true,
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

    if (!progression) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{
                    alignItems: "center"
                }}>
                    <Link href={`/training/progressions/${progression.id}/edit/steps`}
                          style={{color: 'inherit',}}>
                        <Tooltip title="Go Back">
                            <IconButton color="inherit">
                                <ArrowBack fontSize="large"/>
                            </IconButton>
                        </Tooltip>
                    </Link>
                    <Typography variant="h5" gutterBottom>{progression.name} - Step Order</Typography>
                </Stack>
                <OrderList items={progression.steps.map((s) => ({
                    id: s.id,
                    name: `${s.optional ? '(OPTIONAL)' : ''} ${s.lesson.identifier} - ${s.lesson.name}`,
                    order: s.order,
                }))} onSubmit={updateTrainingProgressionStepOrder.bind(null, progression.id)}/>
            </CardContent>
        </Card>
    );

}