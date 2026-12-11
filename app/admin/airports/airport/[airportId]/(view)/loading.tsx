import React from 'react';
import {Stack} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <FormPageSkeleton fields={4}/>
            <CardSkeleton title="Runways" titleVariant="h6" height={200}/>
            <FormPageSkeleton title="New Runway" fields={2}/>
        </Stack>
    );
}
