import React from 'react';
import {
    Card,
    CardContent,
    Typography
} from "@mui/material";
import StaffingRequestTable from "@/components/StaffingRequest/StaffingRequestTable";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isEventStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5">Staffing Requests</Typography>
                <StaffingRequestTable/>
            </CardContent>
        </Card>
    );
}