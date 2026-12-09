import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import LogTable from "@/components/Logs/LogTable";
import {EVENT_ONLY_LOG_MODELS} from "@/lib/log";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isEventStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5">Logs</Typography>
                <LogTable onlyModels={EVENT_ONLY_LOG_MODELS}/>
            </CardContent>
        </Card>
    );
}