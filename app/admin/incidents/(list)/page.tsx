import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import IncidentTable from "@/components/Incident/IncidentTable";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5">Incident Reports</Typography>
                <IncidentTable/>
            </CardContent>
        </Card>
    );
}