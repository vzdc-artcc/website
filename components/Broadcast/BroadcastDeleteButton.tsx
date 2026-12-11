'use client';
import React from 'react';
import {deleteBroadcast} from "@/actions/broadcast";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function BroadcastDeleteButton({broadcast}: { broadcast: { id: string, title: string, } }) {
    return (
        <ConfirmDeleteButton label="Delete Broadcast"
                             warningMessage="Deleting this broadcast will remove it from all selected users.  Click again to confirm."
                             successMessage={`Broadcast '${broadcast.title}' deleted successfully!`}
                             onDelete={() => deleteBroadcast(broadcast.id)}/>
    );
}
