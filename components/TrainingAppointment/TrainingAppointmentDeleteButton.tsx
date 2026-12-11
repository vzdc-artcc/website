'use client';
import React from 'react';
import {TrainingAppointment} from "@/generated/prisma/browser";
import {deleteTrainingAppointment} from "@/actions/trainingAppointment";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function TrainingAppointmentDeleteButton({trainingAppointment, fromAdmin, onDelete}: {
    trainingAppointment: Pick<TrainingAppointment, 'id' | 'start'>,
    fromAdmin?: boolean,
    onDelete?: () => void,
}) {
    return (
        <ConfirmDeleteButton variant="icon" small label="Delete Appointment"
                             warningMessage="Are you sure you want to delete this training appointment?  Click again to confirm."
                             successMessage="Appointment deleted successfully!"
                             disabled={!fromAdmin && Date.now() > trainingAppointment.start.getTime()}
                             onDelete={async () => {
                                 await deleteTrainingAppointment(trainingAppointment.id, fromAdmin);
                                 onDelete?.();
                             }}/>
    );
}
