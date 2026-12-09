import React from 'react';
import {Box, Card, CardContent, Stack, Typography} from "@mui/material";
import CidForm from "@/components/Form/CidForm";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Layout({children}: { children: React.ReactNode, }) {
    await verifyPagePermission(isTrainingStaff);

    const controllers = await getRosteredUserOptions();

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5">Controller Management</Typography>
                    <Box sx={{my: 2,}}>
                        <CidForm basePath="/training/controller" controllers={controllers}/>
                    </Box>
                </CardContent>
            </Card>
            <Box>
                {children}
            </Box>
        </Stack>
    );
}