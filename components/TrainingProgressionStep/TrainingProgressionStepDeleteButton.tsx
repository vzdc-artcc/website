'use client';
import React from 'react';
import {TrainingProgressionStep} from "@/generated/prisma/browser";
import {deleteTrainingProgressionStep} from "@/actions/trainingProgressionStep";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainingProgressionStepDeleteButton({trainingProgressionStep}: {
    trainingProgressionStep: Pick<TrainingProgressionStep, 'id'>,
}) {
    return (
        <ConfirmDeleteButton label="Delete Training Progression Step"
                             warningMessage="Deleting this removes the step from the progression for all students.  Click again to confirm."
                             successMessage="Training progression step deleted successfully!"
                             onDelete={() => deleteTrainingProgressionStep(trainingProgressionStep.id)}/>
    );
}
