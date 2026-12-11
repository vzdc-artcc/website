import React from 'react';
import {Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";

export default function Loading() {
    return (
        <>
            <Typography variant="h5" gutterBottom>Edit Training Session</Typography>
            <FormSkeleton fields={3}/>
            <Skeleton variant="rounded" height={400} sx={{mt: 2,}}/>
        </>
    );
}
