import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainingAssignmentForm from "@/components/TrainingAssignment/TrainingAssignmentForm";
import {redirect} from "next/navigation";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions, getTrainerOptionsWithStudentCounts} from "@/lib/user";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    if (!isTaOrAtaOrWm(session.user)) {
        redirect('/training/assignments');
    }

    const [allUsers, allTrainers] = await Promise.all([
        getRosteredUserOptions(),
        getTrainerOptionsWithStudentCounts(),
    ]);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>New Training Assignment</Typography>
                <TrainingAssignmentForm allUsers={allUsers} allTrainers={allTrainers}/>
            </CardContent>
        </Card>
    );
}
