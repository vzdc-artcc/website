import React from 'react';
import {Card, CardContent, Container, Typography} from "@mui/material";
import VisitorForm from "@/components/Visitor/VisitorForm";
import {getSession} from "@/lib/permissions";
import {toFormUser} from "@/lib/user";
import prisma from "@/lib/db";
import {getRating} from "@/lib/vatsim";
import ErrorCard from "@/components/Error/ErrorCard";
import {Metadata} from "next";
export const metadata: Metadata = {
    title: 'Visitor Request | vZDC',
    description: 'vZDC visitor request page',
};

const DEV_MODE = process.env.NODE_ENV === "development";

export default async function Page() {

    const session = await getSession();

    if (!session) {
        return <ErrorCard heading="Visitor Application"
                          message="You must be logged in to submit a visitor application."/>
    }

    if (session.user.controllerStatus !== "NONE") {
        return <ErrorCard heading="Visitor Application" message="You are already a rostered controller."/>

    }

    if (!DEV_MODE && session.user.rating < 4) {
        return <ErrorCard heading="Visitor Application"
                          message={`You must be a(n) ${getRating(4)} or higher to submit a visitor application.`}/>
    }

    const pendingApplications = await prisma.visitorApplication.count({
        where: {
            userId: session.user.id,
            status: "PENDING",
        },
    });

    if (pendingApplications > 0) {
        return <ErrorCard heading="Visitor Application" message="You already have a pending visiting application."/>
    }

    return (
        <Container maxWidth="md">
            <Card>
                <CardContent>
                    <Typography variant="h5">Visitor Application</Typography>
                    <Typography sx={{my: 1,}}>We appreciate your interest in visiting the Virtual Washington ARTCC. Fill
                        out the following form and a staff member will take a look at your application. This process
                        might take up to 7 business days.</Typography>
                    <VisitorForm user={toFormUser(session.user)}/>
                </CardContent>
            </Card>
        </Container>

    );

}