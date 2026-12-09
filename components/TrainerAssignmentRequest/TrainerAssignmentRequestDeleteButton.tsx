'use client';
import React from 'react';
import {TrainingAssignmentRequest} from "@/generated/prisma/browser";
import {deleteTrainingAssignmentRequest} from "@/actions/trainingAssignmentRequest";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainerAssignmentRequestDeleteButton({request, noTable = false,}: {
    request: Pick<TrainingAssignmentRequest, 'id'>,
    noTable?: boolean,
}) {
    return (
        <ConfirmDeleteButton variant={noTable ? 'icon' : 'grid'} label="Delete Trainer Request"
                             warningMessage="Click again to confirm deletion."
                             successMessage="Request deleted successfully!"
                             redirectTo={noTable ? '/training/requests/home' : undefined}
                             onDelete={() => deleteTrainingAssignmentRequest(request.id)}/>
    );
}
