import React from 'react';
import {Container} from "@mui/material";
import ErrorCard from "@/components/Error/ErrorCard";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {

    const session = await verifyPagePermission();

    if (session?.user.noRequestLoas) {
        return <ErrorCard heading="LOA" message="You are not allowed to access this page."/>
    }

    return (
        <Container maxWidth="md">
            {children}
        </Container>
    );
}