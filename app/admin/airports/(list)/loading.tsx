import React from 'react';
import {Card, CardContent, Stack, Typography} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import FormSkeleton from "@/components/Loading/FormSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <CardSkeleton title="Airports" height={300}/>
            <Card>
                <CardContent>
                    <Typography variant="h6">New TRACON Group</Typography>
                    <FormSkeleton fields={1}/>
                </CardContent>
            </Card>
        </Stack>
    );
}
