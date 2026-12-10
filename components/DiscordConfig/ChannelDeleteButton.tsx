'use client';
import React from 'react';
import {deleteChannel} from "@/actions/discordConfig";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function ChannelDeleteButton({channel}: { channel: { id: string, name: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete '${channel.name}'?  Click again to confirm.`}
                             successMessage={`Channel: '${channel.name}' deleted successfully!`}
                             onDelete={() => deleteChannel(channel.id)}/>
    );
}
