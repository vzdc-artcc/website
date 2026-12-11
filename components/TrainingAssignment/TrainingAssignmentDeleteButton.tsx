'use client';
import React from 'react';
import {TrainingAssignment} from "@/generated/prisma/browser";
import {deleteTrainingAssignment} from "@/actions/trainingAssignment";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainingAssignmentDeleteButton({assignment, noTable = false,}: {
    assignment: Pick<TrainingAssignment, 'id'>,
    noTable?: boolean,
}) {
    return (
        <ConfirmDeleteButton variant={noTable ? 'icon' : 'grid'} label="Delete Training Assignment"
                             warningMessage="Click again to confirm deletion."
                             successMessage="Training assignment deleted successfully!"
                             redirectTo={noTable ? '/training/assignments' : undefined}
                             onDelete={() => deleteTrainingAssignment(assignment.id)}/>
    );
}
