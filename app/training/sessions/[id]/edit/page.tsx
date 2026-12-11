import React from 'react';
import {Typography} from "@mui/material";
import TrainingSessionForm from "@/components/TrainingSession/TrainingSessionForm";
import prisma from "@/lib/db";
import {notFound, redirect} from "next/navigation";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getTrainingSessionFormData} from "@/lib/trainingSession";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    const session = await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const [trainingSession, data] = await Promise.all([
        prisma.trainingSession.findUnique({
            where: {
                id: params.id
            },
            select: {
                id: true,
                studentId: true,
                instructorId: true,
                start: true,
                end: true,
                additionalComments: true,
                trainerComments: true,
                enableMarkdown: true,
            },
        }),
        getTrainingSessionFormData(session.user.id, params.id),
    ]);

    if (!trainingSession) {
        notFound();
    }

    if (session.user.roles.includes("MENTOR") && trainingSession.instructorId !== session.user.id) {
        redirect(`/training/sessions/${params.id}`);
    }

    return (
        <>
            <Typography variant="h5" sx={{mb: 2,}}>Edit Training Session</Typography>
            <TrainingSessionForm trainingSession={trainingSession} timeZone={session.user.timezone} data={data}/>
        </>
    );
}
