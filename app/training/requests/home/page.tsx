import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainerAssignmentRequestsTable from "@/components/TrainerAssignmentRequest/TrainerAssignmentRequestsTable";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 1,}}>Home Controller Trainer Assignment Requests</Typography>
                <TrainerAssignmentRequestsTable controllerStatus="HOME" manageMode={isTaOrAtaOrWm(session.user)}/>
            </CardContent>
        </Card>
    );
}
