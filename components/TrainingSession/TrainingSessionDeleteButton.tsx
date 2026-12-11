'use client';
import React from 'react';
import {TrainingSession} from "@/generated/prisma/browser";
import {deleteTrainingSession} from "@/actions/trainingSession";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainingSessionDeleteButton({trainingSession}: { trainingSession: Pick<TrainingSession, 'id'>, }) {
    return (
        <ConfirmDeleteButton label="Delete Training Session"
                             warningMessage="Deleting this removes it from all records.  Click again to confirm."
                             successMessage="Training session deleted successfully!"
                             onDelete={() => deleteTrainingSession(trainingSession.id)}/>
    );
}
