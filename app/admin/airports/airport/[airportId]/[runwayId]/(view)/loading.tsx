import React from 'react';
import {Stack} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <FormPageSkeleton fields={2}/>
            <CardSkeleton title="Procedures" titleVariant="h6" height={200}/>
            <FormPageSkeleton title="New Procedure" fields={3}/>
        </Stack>
    );
}
