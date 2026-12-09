import React from 'react';
import {Stack, Typography} from "@mui/material";
import {Info} from "@mui/icons-material";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Stack direction="row" spacing={1} sx={{
            alignItems: "center"
        }}>
            <Info color="info"/>
            <Typography>Enter a CID to fetch controller.</Typography>
        </Stack>
    );

}