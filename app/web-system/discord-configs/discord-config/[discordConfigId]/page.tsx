import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {Card, CardContent, Typography} from "@mui/material";
import DiscordConfigForm from "@/components/DiscordConfig/DiscordConfigForm";
import {isWebSystemStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ discordConfigId: string, }>, }) {
    await verifyPagePermission(isWebSystemStaff);

    const params = await props.params;

    const {discordConfigId} = params;
    const discordConfig = await prisma.discordConfig.findUnique({
        where: {
            id: discordConfigId,
        },
    });

    if (!discordConfig) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>Edit Discord Config</Typography>
                <DiscordConfigForm discordConfig={discordConfig}/>
            </CardContent>
        </Card>
    );
}