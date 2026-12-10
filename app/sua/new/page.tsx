import React from 'react';
import {Card, CardContent, Container, Typography} from "@mui/material";
import {getSession} from "@/lib/permissions";
import {toFormUser} from "@/lib/user";
import ErrorCard from "@/components/Error/ErrorCard";
import SuaRequestForm from "@/components/SuaRequest/SuaRequestForm";
import {Metadata} from "next";

const allSuas = (process.env['SUAS'] as string || '').split(',').sort((a, b) => a.localeCompare(b));

export const metadata: Metadata = {
    title: 'Mission Details | vZDC',
    description: 'vZDC mission details page',
};


export default async function Page() {

    const session = await getSession();

    if (!session) {
        return <ErrorCard heading="vSOA Scheduling" message="You must be logged in to view this page."/>
    }

    return (
        <Container maxWidth="md">
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{mb: 2,}}>vSOA Scheduling Request</Typography>
                    <SuaRequestForm user={toFormUser(session.user)} allSuas={allSuas}/>
                </CardContent>
            </Card>
        </Container>
    );
}