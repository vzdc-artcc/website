import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import InnovationLabProjectForm from "@/components/InnovationLab/InnovationLabProjectForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New Innovation Lab Project</Typography>
                <InnovationLabProjectForm/>
            </CardContent>
        </Card>
    );
}