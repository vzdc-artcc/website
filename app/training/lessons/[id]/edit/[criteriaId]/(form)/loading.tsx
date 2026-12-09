import React from 'react';
import {Card, CardContent, Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom><Skeleton width="40%"/></Typography>
                <FormSkeleton fields={3}/>
                <Typography variant="h6" sx={{mt: 2, mb: 1,}}>Criteria Cells</Typography>
                <TableSkeleton rows={3} columns={4}/>
                <FormSkeleton fields={3}/>
            </CardContent>
        </Card>
    );
}
