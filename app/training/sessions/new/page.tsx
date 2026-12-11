import React from 'react';
import {Typography} from "@mui/material";
import TrainingSessionForm from "@/components/TrainingSession/TrainingSessionForm";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getTrainingSessionFormData} from "@/lib/trainingSession";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    const data = await getTrainingSessionFormData(session.user.id);

    return (
        <>
            <Typography variant="h5" gutterBottom>New Training Session</Typography>
            <TrainingSessionForm timeZone={session.user.timezone} data={data}/>
        </>
    );

}
