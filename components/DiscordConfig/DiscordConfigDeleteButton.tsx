'use client';
import React from 'react';
import {deleteDiscordConfig} from "@/actions/discordConfig";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function DiscordConfigDeleteButton({discordConfig}: { discordConfig: { id: string, name: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete '${discordConfig.name}'?  This will delete ALL channels, roles, etc contained inside it.  Click again to confirm.`}
                             successMessage={`Discord Config '${discordConfig.name}' deleted successfully!`}
                             onDelete={() => deleteDiscordConfig(discordConfig.id)}/>
    );
}
