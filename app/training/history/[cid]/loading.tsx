import React from 'react';
import {Box, Typography} from "@mui/material";
import DataGridSkeleton from "@/components/Loading/DataGridSkeleton";

export default function Loading() {
    return (
        <Box>
            <Typography variant="h5" sx={{mb: 1,}}>Training Sessions</Typography>
            <DataGridSkeleton/>
        </Box>
    );
}
