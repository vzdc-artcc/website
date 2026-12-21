import ArchivedAlert from "@/components/EventManager/ArchivedAlert";
import EventControls from "@/components/EventManager/EventControls";
import EventPositionsTable from "@/components/EventManager/EventPositionsTable";
import EventSplitAlert from "@/components/EventManager/EventSplitAlert";
import EventSplitEditor from "@/components/EventManager/EventSplitEditor";
import EventPresetSelector from "@/components/EventManager/EventPresetSelector";
import HiddenAlert from "@/components/EventManager/HiddenAlert";
import EventPositionRequestForm from "@/components/EventPosition/EventPositionRequestForm";
import prisma from "@/lib/db";
import {ExpandMore} from "@mui/icons-material";
import {Accordion, AccordionDetails, AccordionSummary, Paper, Stack, Typography} from "@mui/material";
import {notFound} from "next/navigation";
import React, {cache, Suspense} from "react";
import OpsPlanForm from "@/components/EventManager/OpsPlanForm";
import TmiForm from "@/components/EventManager/TmiForm";
import OpsPlanFreeTextForm from "@/components/EventManager/OpsPlanFreeTextForm";
import OpsPlanView from "@/components/OpsPlan/OpsPlanView";
import OpsPlanFileForm from "@/components/EventManager/OpsPlanFileForm";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";
import {getManagerEventPositions} from "@/lib/eventPosition";
import {getRosteredUserOptions} from "@/lib/user";
import {Event} from "@/generated/prisma/client";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import FormSkeleton from "@/components/Loading/FormSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

type CurrentUser = { id: string, timezone: string, };

// both forms that pick a controller share one query
const getUsers = cache(getRosteredUserOptions);

async function ManagerOpsPlanForm({event, currentUser}: { event: Event, currentUser: CurrentUser, }) {
    const users = await getUsers();

    return <OpsPlanForm event={event} admin currentUser={currentUser} allUsers={users} />;
}

async function ManagerPositionRequestForm({event, currentUser}: { event: Event, currentUser: CurrentUser, }) {
    const users = await getUsers();

    return <EventPositionRequestForm event={event} admin currentUser={currentUser} allUsers={users} />;
}

async function ManagerPositionsTable({event}: { event: Event, }) {
    const positions = await getManagerEventPositions(event.id);

    return <EventPositionsTable event={event} positions={positions} />;
}

export default async function Page({params}: { params: Promise<{ id: string }> }) {
    const session = await verifyPagePermission(isEventStaff);

    const {id} = await params;

    const event = await prisma.event.findUnique({
        where: {
            id,
        },
    });

    if (!event) {
        notFound();
    }

    const currentUser = {id: session.user.id, timezone: session.user.timezone,};

    return (
        <Stack spacing={2}>
            { event.archived && <ArchivedAlert /> }
            { event.hidden && !event.archived && <HiddenAlert /> }
            <Suspense fallback={null}>
                <EventSplitAlert event={event} />
            </Suspense>
            <EventControls event={event} />

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>Preset Positions</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <EventPresetSelector event={event} />
                </AccordionDetails>
            </Accordion>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>OPS Plan</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Suspense fallback={<FormSkeleton fields={4}/>}>
                        <ManagerOpsPlanForm event={event} currentUser={currentUser} />
                    </Suspense>
                </AccordionDetails>
            </Accordion>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>TMIs</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <TmiForm event={event} admin />
                </AccordionDetails>
            </Accordion>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>OPS Plan Free Text</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <OpsPlanFreeTextForm event={event} admin />
                </AccordionDetails>
            </Accordion>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>OPS Plan Files</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <OpsPlanFileForm eventId={event.id} />
                </AccordionDetails>
            </Accordion>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>Sector Splits</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Suspense fallback={<FormSkeleton fields={4}/>}>
                        <EventSplitEditor event={event} />
                    </Suspense>
                </AccordionDetails>
            </Accordion>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>Manually Assign Controller</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Suspense fallback={<FormSkeleton fields={4}/>}>
                        <ManagerPositionRequestForm event={event} currentUser={currentUser} />
                    </Suspense>
                </AccordionDetails>
            </Accordion>

            <Suspense fallback={(
                <CardSkeleton title="Controller Positions" titleVariant="h6">
                    <TableSkeleton rows={8} headers={['Controller', 'Rq Pos', 'Rq Sec Pos', 'Rq Time', 'Notes', 'Fin Pos', 'Fin Time', 'Fin Notes']}/>
                </CardSkeleton>
            )}>
                <ManagerPositionsTable event={event} />
            </Suspense>

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>OPS Plan Preview</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Paper elevation={2} sx={{ p: 4 }}>
                        <Suspense fallback={<FormSkeleton fields={6}/>}>
                            <OpsPlanView eventId={event.id}/>
                        </Suspense>
                    </Paper>
                </AccordionDetails>
            </Accordion>
        </Stack>
    );
}
