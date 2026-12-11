import React from 'react';
import {Card, CardContent, Stack, Typography} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5">Discord Configs</Typography>
                </CardContent>
            </Card>
            <FormPageSkeleton title="New Config" fields={2}/>
            <CardSkeleton titleVariant="h6" height={200}/>
        </Stack>
    );
}
