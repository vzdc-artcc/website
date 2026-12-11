import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import FeedbackTable from "@/components/Feedback/FeedbackTable";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 1,}}>Feedback</Typography>
                <FeedbackTable/>
            </CardContent>
        </Card>
    );

}