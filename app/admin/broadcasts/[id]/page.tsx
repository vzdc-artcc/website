import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {Card, CardContent, Typography} from "@mui/material";
import BroadcastForm from "@/components/Broadcast/BroadcastForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page({params}: { params: Promise<{ id: string, }>, }) {
    await verifyPagePermission(isStaff);

    const {id} = await params;

    // the recipients cannot be changed after a broadcast is created, so the groups are not loaded here
    const [broadcast, files] = await Promise.all([
        prisma.changeBroadcast.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                title: true,
                description: true,
                file: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        }),
        prisma.file.findMany({
            orderBy: {
                order: 'asc',
            },
            select: {
                id: true,
                name: true,
            },
        }),
    ]);

    if (!broadcast) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>Edit Broadcast - {broadcast.title}</Typography>
                <BroadcastForm allFiles={files} broadcast={broadcast}
                               file={broadcast.file || undefined}/>
            </CardContent>
        </Card>
    );
}
