import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import DataGridSkeleton from "@/components/Loading/DataGridSkeleton";

// a table page: the heading (with the button next to it when the page has one), an optional line of text and the grid
export default function DataTablePageSkeleton({title, description, action, card = true,}: {
    title?: string,
    description?: boolean,
    action?: boolean,
    card?: boolean,
}) {
    const content = (
        <>
            <Stack direction="row" sx={{justifyContent: "space-between", alignItems: "center",}}>
                <Typography variant="h5">{title || <Skeleton width={250}/>}</Typography>
                {action && <Skeleton variant="rounded" width={120} height={30}/>}
            </Stack>
            {description && <Skeleton width="60%"/>}
            <DataGridSkeleton/>
        </>
    );

    if (!card) {
        return content;
    }

    return (
        <Card>
            <CardContent>
                {content}
            </CardContent>
        </Card>
    );
}
