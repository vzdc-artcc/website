import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Stack direction="row" sx={{justifyContent: "space-between", alignItems: "center", mb: 2,}}>
                    <Typography variant="h5">OTS Recommendations</Typography>
                    <Skeleton variant="rounded" width={120} height={30}/>
                </Stack>
                <TableSkeleton headers={['Student', 'Rating', 'Instructor', 'Appointment', 'Notes', 'Actions']}/>
            </CardContent>
        </Card>
    );
}
