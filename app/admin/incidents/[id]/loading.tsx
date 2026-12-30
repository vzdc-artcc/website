import React from 'react';
import {Card, CardContent, Skeleton, Typography} from "@mui/material";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>Incident Report</Typography>
                <Skeleton variant="rounded" height={48} sx={{mb: 2,}}/>
                <Skeleton variant="rounded" height={37} width={150}/>
            </CardContent>
        </Card>
    );
}
