import React from 'react';
import {Stack} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";
import DataTablePageSkeleton from "@/components/Loading/DataTablePageSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <FormPageSkeleton fields={3}/>
            <DataTablePageSkeleton action/>
        </Stack>
    );
}
