import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{justifyContent: "space-between",}}>
                    <Typography variant="h5">Certification Types</Typography>
                    <Skeleton variant="rounded" width={300} height={42}/>
                </Stack>
                <TableSkeleton rows={8} headers={['Name', 'Active Solo Endorsements', 'Actions']}/>
            </CardContent>
        </Card>
    );
}
