import React from 'react';
import {Card, CardContent, Container, Typography} from "@mui/material";
import prisma from "@/lib/db";
import FeedbackFormWrapper from "@/components/Feedback/FeedbackFormWrapper";
import {getSession} from "@/lib/permissions";
import {toFormUser} from "@/lib/user";
import ErrorCard from "@/components/Error/ErrorCard";
import {Metadata} from "next";

export const metadata: Metadata = {
    title: 'Feedback | vZDC',
    description: 'vZDC feedback page',
};

export default async function Page() {
    const session = await getSession();

    if (!session) {
        return <ErrorCard heading="Feedback" message="You must be logged in to submit feedback."/>
    }

    const controllers = await prisma.user.findMany({
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
        },
        where: {
            controllerStatus: {
                not: "NONE",
            },
            OR: [
                {
                    hiddenFromRoster: null,
                },
                {
                    hiddenFromRoster: {
                        not: true,
                    },
                },
            ],
        },
        orderBy: {
            lastName: 'asc',
        },
    });

    return (
        <Container maxWidth="md">
            <Card>
                <CardContent>
                    <Typography variant="h5">Feedback</Typography>
                    <FeedbackFormWrapper controllers={controllers} user={toFormUser(session.user)}/>
                </CardContent>
            </Card>
        </Container>
    );

}
