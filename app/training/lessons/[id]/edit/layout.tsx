import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {

    const session = await verifyPagePermission(isTrainingStaff);

    if (!session || !session.user.roles.includes("STAFF")) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h5">You must be staff to access this page.</Typography>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            {children}
        </>
    );
}