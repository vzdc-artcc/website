import React from 'react';
import {Card, CardContent, Skeleton, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5"><Skeleton width="40%"/></Typography>
                <Skeleton width="20%"/>
                <Skeleton/>
                <Skeleton width="80%"/>
                <Typography variant="h6" sx={{mt: 2,}}>Grading</Typography>
                <TableSkeleton/>
            </CardContent>
        </Card>
    );
}
