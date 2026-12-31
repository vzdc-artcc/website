import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Card>
            <CardContent>
                <Typography>Select a lesson to read its facility instructor guide.</Typography>
            </CardContent>
        </Card>
    );
}
