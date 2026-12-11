import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import ProgressionAssignmentForm from "@/components/ProgressionAssignment/ProgressionAssignmentForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Page({params}: { params: Promise<{ cid: string }> }) {
    await verifyPagePermission(isStaff);

    const {cid} = await params;

    const [user, allUsers, allProgressions] = await Promise.all([
        prisma.user.findUnique({
            where: {
                cid,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                cid: true,
                trainingProgressionId: true,
            },
        }),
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

    if (!user) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>Progression Assignment
                    - {user.firstName} {user.lastName} ({user.cid})</Typography>
                <ProgressionAssignmentForm allUsers={allUsers} allProgressions={allProgressions}
                                           currentAssignment={{
                                               userId: user.id,
                                               progressionId: user.trainingProgressionId,
                                           }}/>
            </CardContent>
        </Card>
    );
}
