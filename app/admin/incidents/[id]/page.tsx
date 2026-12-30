import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import IncidentReportViewer from "@/components/Incident/IncidentReportViewer";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {id} = params;

    // Do not load the report here. viewIncident returns it and logs the view.
    const incident = await prisma.incidentReport.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
        },
    });

    if (!incident) {
        notFound();
    }

    return <IncidentReportViewer key={incident.id} id={incident.id}/>;
}
