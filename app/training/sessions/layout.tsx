import React from 'react';
import {Card, CardContent} from "@mui/material";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Card>
            <CardContent>
                {children}
            </CardContent>
        </Card>
    );
}