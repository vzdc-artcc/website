'use client';
import React from 'react';
import {deleteTraconGroup} from "@/actions/airports";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TraconGroupDeleteButton({traconGroup}: { traconGroup: { id: string, name: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete '${traconGroup.name}'?  This will delete ALL airports contained inside it.  Click again to confirm.`}
                             successMessage={`TRACON Group '${traconGroup.name}' deleted successfully!`}
                             onDelete={() => deleteTraconGroup(traconGroup.id)}/>
    );
}
