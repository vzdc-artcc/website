import React from 'react';
import {Box, Paper, Skeleton} from "@mui/material";

export default function Loading() {
    return (
        <Box sx={{px: 2, py: 3,}}>
            <Paper elevation={2} sx={{p: 4,}}>
                <Skeleton variant="text" width="40%" sx={{fontSize: '2rem',}}/>
                <Skeleton width="30%"/>
                <Skeleton variant="rounded" height={500} sx={{mt: 2,}}/>
            </Paper>
        </Box>
    );
}
