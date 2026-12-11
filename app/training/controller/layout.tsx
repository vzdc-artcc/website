import React from 'react';
import {Box, Card, CardContent, Stack, Typography} from "@mui/material";
import RosteredCidForm from "@/components/Form/RosteredCidForm";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode, }) {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5">Controller Management</Typography>
                    <Box sx={{my: 2,}}>
                        <RosteredCidForm basePath="/training/controller"/>
                    </Box>
                </CardContent>
            </Card>
            <Box>
                {children}
            </Box>
        </Stack>
    );
}