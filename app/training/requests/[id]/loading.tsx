import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5" gutterBottom><Skeleton width="50%"/></Typography>
                    <Skeleton width="30%"/>
                    <Skeleton width="40%"/>
                    <Skeleton width="35%"/>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Typography variant="h6" gutterBottom>Interested Trainers</Typography>
                    <Skeleton width="40%"/>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Typography variant="h6" gutterBottom><Skeleton width="30%"/></Typography>
                    <FormSkeleton fields={3}/>
                </CardContent>
            </Card>
        </Stack>
    );
}
