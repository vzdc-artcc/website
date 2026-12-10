import React from 'react';
import {Skeleton, Stack} from "@mui/material";

// the rows of a home page card while its data loads
export default function HomeListSkeleton({rows, height = 72,}: { rows: number, height?: number, }) {
    return (
        <Stack direction="column" spacing={1}>
            {Array.from({length: rows}, (_, idx) => <Skeleton key={idx} variant="rounded" height={height}/>)}
        </Stack>
    );
}
