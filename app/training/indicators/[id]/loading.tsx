import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5"><Skeleton width="50%"/></Typography>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Typography variant="h6" gutterBottom>General Information</Typography>
                    <FormSkeleton fields={1}/>
                </CardContent>
            </Card>
            {[0, 1].map((idx) => (
                <Card key={idx}>
                    <CardContent>
                        <Typography variant="h6" gutterBottom><Skeleton width="30%"/></Typography>
                        <TableSkeleton rows={3} columns={2}/>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    );
}
