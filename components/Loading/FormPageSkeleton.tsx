import React from 'react';
import {Card, CardContent, Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";

export default function FormPageSkeleton({title, fields,}: { title?: string, fields?: number, }) {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>{title || <Skeleton width="30%"/>}</Typography>
                <FormSkeleton fields={fields}/>
            </CardContent>
        </Card>
    );
}
