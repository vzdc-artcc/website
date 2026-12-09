import React from 'react';
import {Card, CardContent} from "@mui/material";
import TrainingSessionInformation from "@/components/TrainingSession/TrainingSessionInformation";
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    const session = await verifyPagePermission();

    const params = await props.params;

    const {id} = params;

    const trainingSession = await prisma.trainingSession.findUnique({
        where: {
            id: id,
        },
        select: {
            studentId: true,
        },
    });

    if (!trainingSession || trainingSession.studentId !== session.user.id) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <TrainingSessionInformation id={id}/>
            </CardContent>
        </Card>
    );
}