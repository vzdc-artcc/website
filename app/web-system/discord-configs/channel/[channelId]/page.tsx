import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {
    Card,
    CardContent,
    Typography
} from "@mui/material";
import ChannelForm from "@/components/DiscordConfig/ChannelForm";
import {isWebSystemStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ channelId: string, }>, }) {
    await verifyPagePermission(isWebSystemStaff);

    const params = await props.params;

    const {channelId} = params;

    const channel = await prisma.discordChannel.findUnique({
        where: {
            id: channelId,
        },
    });

    if (!channel) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>{channel.name}</Typography>
                <ChannelForm
                    discordConfigId={channel.discordConfigId}
                    channel={channel}
                />
            </CardContent>
        </Card>
    );
}