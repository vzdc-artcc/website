import React from 'react';
import {Card, CardContent, Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";
import DataGridSkeleton from "@/components/Loading/DataGridSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5"><Skeleton width="40%"/></Typography>
                <Typography variant="h6" sx={{mt: 2,}}>Edit Category</Typography>
                <FormSkeleton fields={1}/>
                <Typography variant="h6" sx={{mt: 4,}}>Files</Typography>
                <DataGridSkeleton/>
            </CardContent>
        </Card>
    );
}
