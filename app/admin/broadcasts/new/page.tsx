import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import BroadcastForm from "@/components/Broadcast/BroadcastForm";
import prisma from "@/lib/db";
import {isStaff, verifyPagePermission} from "@/lib/permissions";
import {getMailRecipients} from "@/lib/mailGroups";

export default async function Page() {
    await verifyPagePermission(isStaff);

    const [{groups}, files] = await Promise.all([
        getMailRecipients(),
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

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New Broadcast</Typography>
                <BroadcastForm allFiles={files} groups={groups}/>
            </CardContent>
        </Card>
    );

}
