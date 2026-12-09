import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import LogTable from "@/components/Logs/LogTable";
import {TRAINING_ONLY_LOG_MODELS} from "@/lib/log";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5">Logs</Typography>
                <LogTable onlyModels={TRAINING_ONLY_LOG_MODELS}/>
            </CardContent>
        </Card>
    );
}