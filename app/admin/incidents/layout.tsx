import React from 'react';
import {Stack, Typography} from "@mui/material";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isStaff);

    return (
        <Stack direction="column" spacing={1}>
            <Typography
                variant="subtitle2"
                sx={{
                    color: 'red',
                    fontWeight: "bold",
                    textAlign: "center",
                    border: 1
                }}>DO NOT
                DISSEMINATE</Typography>
            {children}
        </Stack>
    );
}