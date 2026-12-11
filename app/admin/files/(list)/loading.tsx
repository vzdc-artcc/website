import React from 'react';
import {Stack} from "@mui/material";
import DataTablePageSkeleton from "@/components/Loading/DataTablePageSkeleton";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <DataTablePageSkeleton title="File Center" action/>
            <FormPageSkeleton title="New File Category" fields={1}/>
        </Stack>
    );
}
