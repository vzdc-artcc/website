import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainerRequestManualForm from "@/components/TrainerAssignmentRequest/TrainerRequestManualForm";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    const users = await getRosteredUserOptions();

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>Manual Trainer Request Form</Typography>
                <TrainerRequestManualForm students={users}/>
            </CardContent>
        </Card>
    );
}
