import React from 'react';
import {Skeleton, Stack} from "@mui/material";

export default function FormSkeleton({fields = 4,}: { fields?: number, }) {
    return (
        <Stack direction="column" spacing={2} sx={{mt: 1,}}>
            {Array.from({length: fields}, (_, idx) => (
                <Skeleton key={idx} variant="rounded" height={56}/>
            ))}
            <Skeleton variant="rounded" width={120} height={36}/>
        </Stack>
    );
}
