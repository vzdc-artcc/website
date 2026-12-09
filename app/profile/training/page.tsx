import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainingSessionTable from "@/components/TrainingSession/TrainingSessionTable";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission();

    return session && (
        <Card>
            <CardContent>
                <Typography variant="h6">Training Tickets</Typography>
                <Typography sx={{my: 1,}}>All times in GMT</Typography>
                <TrainingSessionTable onlyUser={session.user}/>
            </CardContent>
        </Card>
    );
}