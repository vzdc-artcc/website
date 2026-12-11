import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import IncidentReportForm from "@/components/Incident/IncidentReportForm";
import prisma from "@/lib/db";
import ErrorCard from "@/components/Error/ErrorCard";
import {getSession} from "@/lib/permissions";

export default async function Page() {
    const session = await getSession();

    if (!session) {
        return <ErrorCard heading="Incident Report" message="You must be logged in to submit an incident report."/>
    }

    const allUsers = await prisma.user.findMany({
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
        },
        orderBy: {
            lastName: 'asc',
        },
    });

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>New Incident Report</Typography>
                <IncidentReportForm allUsers={allUsers}/>
            </CardContent>
        </Card>
    );
}
