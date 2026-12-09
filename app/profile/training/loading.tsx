import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import DataGridSkeleton from "@/components/Loading/DataGridSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h6">Training Tickets</Typography>
                <Typography sx={{my: 1,}}>All times in GMT</Typography>
                <DataGridSkeleton/>
            </CardContent>
        </Card>
    );
}
