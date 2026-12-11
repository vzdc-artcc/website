import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainerReleaseRequestTable from "@/components/TrainerReleaseRequest/TrainerReleaseRequestTable";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5">Trainer Release Requests</Typography>
                <TrainerReleaseRequestTable manageMode={isTaOrAtaOrWm(session.user)}/>
            </CardContent>
        </Card>
    );
}