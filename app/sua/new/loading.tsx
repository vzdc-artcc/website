import React from 'react';
import {Container} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <Container maxWidth="md">
            <FormPageSkeleton title="vSOA Scheduling Request" fields={6}/>
        </Container>
    );
}
