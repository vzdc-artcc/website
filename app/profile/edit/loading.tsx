import React from 'react';
import {Stack, Typography} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <Typography variant="h4">Edit Profile</Typography>
            <FormPageSkeleton fields={6}/>
        </Stack>
    );
}
