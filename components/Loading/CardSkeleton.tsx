import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";

// shows the real title when it is known, so only the data part of the card is a skeleton
export default function CardSkeleton({title, titleVariant = 'h5', height, lines, children,}: {
    title?: string,
    titleVariant?: 'h5' | 'h6',
    height?: number,
    lines?: number,
    children?: React.ReactNode,
}) {
    return (
        <Card>
            <CardContent>
                <Typography variant={titleVariant} gutterBottom>{title || <Skeleton width="40%"/>}</Typography>
                {children}
                {height && <Skeleton variant="rounded" height={height}/>}
                {lines && <Stack>
                    {Array.from({length: lines}, (_, idx) => <Skeleton key={idx}/>)}
                </Stack>}
            </CardContent>
        </Card>
    );
}
