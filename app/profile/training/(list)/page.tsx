import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import TrainingSessionTable from "@/components/TrainingSession/TrainingSessionTable";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission();

    return (
        <Card>
            <CardContent>
                <Typography variant="h6">Training Tickets</Typography>
                <Typography sx={{my: 1,}}>All times in GMT</Typography>
                <TrainingSessionTable onlyUserId={session.user.id}/>
            </CardContent>
        </Card>
    );
}