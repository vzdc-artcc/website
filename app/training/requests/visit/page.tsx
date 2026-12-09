import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import VisitTrainerAssignmentRequestsTable from "@/components/TrainerAssignmentRequest/VisitTrainerAssignmentRequestsTable";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    const isTaOrAtaOrWm = session?.user?.staffPositions.includes('TA') || session?.user?.staffPositions.includes('ATA') || session?.user?.staffPositions.includes('WM');

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 1,}}>Visiting Controller Trainer Assignment Requests</Typography>
                <VisitTrainerAssignmentRequestsTable manageMode={!!isTaOrAtaOrWm}/>
            </CardContent>
        </Card>
    );
}