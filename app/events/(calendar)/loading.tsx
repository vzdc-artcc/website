import React from 'react';
import {Container, Skeleton} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Container maxWidth="lg">
            <Skeleton variant="rounded" height={64} sx={{mb: 2,}}/>
            <CardSkeleton height={700}/>
        </Container>
    );
}
