import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";

// the order pages and the progression steps: a title and a list of rows
export default function OrderListSkeleton({title, rows = 5,}: { title?: string, rows?: number, }) {
    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>{title || <Skeleton width={250}/>}</Typography>
                <Stack direction="column" spacing={1}>
                    {Array.from({length: rows}, (_, idx) => <Skeleton key={idx} variant="rounded" height={48}/>)}
                </Stack>
            </CardContent>
        </Card>
    );
}
