'use client';
import React from 'react';
import {TrainingProgression} from "@/generated/prisma/browser";
import {deleteTrainingProgression} from "@/actions/trainingProgression";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainingProgressionDeleteButton({trainingProgression}: {
    trainingProgression: Pick<TrainingProgression, 'id'>,
}) {
    return (
        <ConfirmDeleteButton label="Delete Training Progression"
                             warningMessage="Deleting this removes it from all students and deletes all the steps.  Click again to confirm."
                             successMessage="Training progression deleted successfully!"
                             onDelete={() => deleteTrainingProgression(trainingProgression.id)}/>
    );
}
