'use client';
import React from 'react';
import {Box, CircularProgress} from "@mui/material";

export default function OnboardingLoading({children, show, size = 50,}: {
    children: React.ReactNode,
    show: boolean,
    size?: number,
}) {

    if (!show) {
        return <>{children}</>;
    }

    return (
        <Box sx={{width: '100%',}}>
            <CircularProgress size={size} color="inherit"/>
        </Box>
    );
}