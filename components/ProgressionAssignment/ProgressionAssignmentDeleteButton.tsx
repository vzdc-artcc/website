'use client';
import React from 'react';
import {deleteProgressionAssignment} from "@/actions/progressionAssignment";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function ProgressionAssignmentDeleteButton({user}: {
    user: { id: string, },
}) {
    return (
        <ConfirmDeleteButton label="Delete Progression Assignment"
                             warningMessage="Deleting this removes the progression from this user but will NOT affect any existing training sessions.  Click again to confirm."
                             successMessage="Progression assignment deleted successfully!"
                             onDelete={() => deleteProgressionAssignment(user.id)}/>
    );
}
