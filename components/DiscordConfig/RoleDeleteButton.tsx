'use client';
import React from 'react';
import {deleteRole} from "@/actions/discordConfig";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function RoleDeleteButton({role}: { role: { id: string, name: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete '${role.name}'?  Click again to confirm.`}
                             successMessage={`Role: '${role.name}' deleted successfully!`}
                             onDelete={() => deleteRole(role.id)}/>
    );
}
