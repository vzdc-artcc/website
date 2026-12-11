import React from 'react';
import {Container, Stack, Typography} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Container maxWidth="lg" sx={{py: 3,}}>
            <Typography variant="h4" sx={{mb: 2,}}>Published OPS Plans</Typography>
            <Stack direction="column" spacing={2}>
                {Array.from({length: 2}, (_, idx) => <CardSkeleton key={idx} height={260}/>)}
            </Stack>
        </Container>
    );
}
