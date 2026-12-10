'use client';
import React from 'react';
import {deleteRunway} from "@/actions/airports";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function RunwayDeleteButton({runway}: { runway: { id: string, name: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete runway '${runway.name}'?  Click again to confirm.`}
                             successMessage={`Runway '${runway.name}' deleted successfully`}
                             onDelete={() => deleteRunway(runway.id)}/>
    );
}
