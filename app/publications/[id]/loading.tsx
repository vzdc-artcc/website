import React from 'react';
import {Card, CardContent, Skeleton, Typography} from "@mui/material";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h4" sx={{mb: 1,}}><Skeleton width="40%"/></Typography>
                <Skeleton variant="rectangular" height="100vh"/>
            </CardContent>
        </Card>
    );
}
