import React from 'react';
import {notFound} from "next/navigation";
import {Card, CardContent, Typography} from "@mui/material";
import prisma from "@/lib/db";
import DiscordRoleForm from "@/components/DiscordConfig/DiscordRoleForm";
import {isWebSystemStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { searchParams: Promise<{ discordConfigId?: string, }> }) {
    await verifyPagePermission(isWebSystemStaff);

    const searchParams = await props.searchParams;

    const {discordConfigId} = searchParams;

    if (!discordConfigId) {
        notFound();
    }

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
                <Typography variant="h5">New Role</Typography>
                <Typography variant="subtitle2" sx={{mb: 2,}}>{discordConfig.name}</Typography>
                <DiscordRoleForm discordConfigId={discordConfig.id}/>
            </CardContent>
        </Card>
    );
}