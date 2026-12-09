import React from 'react';
import {Card, CardContent, Stack, Typography} from "@mui/material";
import {Info} from "@mui/icons-material";
import {isStaff, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {

    const session = await verifyPagePermission(isTrainingStaff);

    if (!isStaff(session.user)) {
        return (
            <Card>
                <CardContent>
                    <Stack direction="row" spacing={1} sx={{
                        alignItems: "center"
                    }}>
                        <Info color="error"/>
                        <Typography>You do not have access to this page.</Typography>
                    </Stack>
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