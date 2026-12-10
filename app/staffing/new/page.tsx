import React from 'react';
import {getSession} from "@/lib/permissions";
import {toFormUser} from "@/lib/user";
import {Card, CardContent, Container, Typography} from "@mui/material";
import StaffingRequestFormWrapper from "@/components/StaffingRequest/StaffingRequestFormWrapper";
import ErrorCard from "@/components/Error/ErrorCard";
import {Metadata} from "next";
export const metadata: Metadata = {
    title: 'Request Staffing | vZDC',
    description: 'vZDC staffing request page',
};

export default async function Page() {

    const session = await getSession();

    if (!session) {
        return <ErrorCard heading="Staffing Request" message="You must be logged in to view this page."/>
    }

    return (
        <Container maxWidth="md">
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{mb: 2,}}>Staffing Request</Typography>
                    <StaffingRequestFormWrapper user={toFormUser(session.user)}/>
                </CardContent>
            </Card>
        </Container>
    );
}