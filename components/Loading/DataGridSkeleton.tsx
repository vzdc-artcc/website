import React from 'react';
import {Box, Skeleton, Stack} from "@mui/material";

// the same outline as DataTable: toolbar, header, rows of 52px and the pagination footer
export default function DataGridSkeleton({rows = 10,}: { rows?: number, }) {
    return (
        <Box sx={{mt: 2, border: 1, borderColor: 'divider', borderRadius: 1,}}>
            <Stack direction="row" sx={{justifyContent: 'flex-end', p: 1,}}>
                <Skeleton variant="rounded" width={200} height={36}/>
            </Stack>
            <Skeleton variant="rectangular" height={56}/>
            {Array.from({length: rows}, (_, idx) => (
                <Box key={idx} sx={{height: 52, px: 1, display: 'flex', alignItems: 'center', borderTop: 1, borderColor: 'divider',}}>
                    <Skeleton width="100%"/>
                </Box>
            ))}
            <Stack direction="row" sx={{justifyContent: 'flex-end', p: 1, borderTop: 1, borderColor: 'divider',}}>
                <Skeleton width={250} height={36}/>
            </Stack>
        </Box>
    );
}
