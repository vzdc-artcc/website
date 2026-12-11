'use client';
import React from 'react';
import {deleteTrainingRelease} from "@/actions/trainingAssignmentRelease";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainerReleaseDeleteButton({studentId}: { studentId: string, }) {
    return (
        <ConfirmDeleteButton label="Delete Trainer Release Request"
                             warningMessage="Click again to confirm deletion."
                             successMessage="Training release request deleted successfully!"
                             onDelete={() => deleteTrainingRelease(studentId)}/>
    );
}
