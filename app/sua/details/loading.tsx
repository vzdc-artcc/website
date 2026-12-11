import React from 'react';
import {Container} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Container maxWidth="md">
            <CardSkeleton title="Mission Information" lines={10}/>
        </Container>
    );
}
