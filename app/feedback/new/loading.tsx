import React from 'react';
import {Container} from "@mui/material";
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <Container maxWidth="md">
            <FormPageSkeleton title="Feedback" fields={8}/>
        </Container>
    );
}
