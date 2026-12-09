import React from 'react';
import TrainingSessionInformation from "@/components/TrainingSession/TrainingSessionInformation";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    return (
        <TrainingSessionInformation id={params.id} trainerView/>
    );
}