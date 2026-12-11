import React from 'react';
import {Box, Card, CardContent, Stack, Typography} from "@mui/material";
import RosteredCidForm from "@/components/Form/RosteredCidForm";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode, }) {
    await verifyPagePermission(isEventStaff);


    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5">Event Controller Statistics</Typography>
                    <Box sx={{my: 2,}}>
                        <RosteredCidForm basePath="/events/admin/controller"/>
                    </Box>
                </CardContent>
            </Card>
            <Box>
                {children}
            </Box>
        </Stack>
    );
}