'use client';
import React from 'react';
import {Button, ButtonGroup, Tooltip} from "@mui/material";
import {toast} from "react-toastify";
import {sendDiscordEventPositionData} from "@/actions/discord";

export default function SendDiscordEventDataButton({event}: {
    event: { id: string, archived: Date | null, hidden: boolean, },
}) {

    const send = async (ping: boolean) => {
        const error = await sendDiscordEventPositionData(event.id, ping);

        if (error) {
            toast.error(`Failed to send event data to Discord: ${error}`);
            return;
        }

        toast.success('Event data sent to Discord successfully!');
    }

    return (
        <ButtonGroup size="small">
            <Tooltip title="Post to discord with ping">
                <Button variant="outlined" color="inherit" onClick={() => send(true)}
                        disabled={!!event.archived || event.hidden}>Post to Discord</Button>
            </Tooltip>
            <Tooltip title="Post to discord with no ping">
                <Button variant="outlined" color="inherit" onClick={() => send(false)}
                        disabled={!!event.archived || event.hidden}>No Ping</Button>
            </Tooltip>
        </ButtonGroup>
    );
}
