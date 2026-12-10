import ArchivedAlert from "@/components/EventManager/ArchivedAlert";
import EventControls from "@/components/EventManager/EventControls";
import EventPositionsTable from "@/components/EventManager/EventPositionsTable";
import EventPresetSelector from "@/components/EventManager/EventPresetSelector";
import HiddenAlert from "@/components/EventManager/HiddenAlert";
import EventPositionRequestForm from "@/components/EventPosition/EventPositionRequestForm";
import prisma from "@/lib/db";
import {ExpandMore} from "@mui/icons-material";
import {Accordion, AccordionDetails, AccordionSummary, Paper, Stack, Typography} from "@mui/material";
import {notFound} from "next/navigation";
import OpsPlanForm from "@/components/EventManager/OpsPlanForm";
import TmiForm from "@/components/EventManager/TmiForm";
import OpsPlanFreeTextForm from "@/components/EventManager/OpsPlanFreeTextForm";
import OpsPlanView from "@/components/OpsPlan/OpsPlanView";
import OpsPlanFileForm from "@/components/EventManager/OpsPlanFileForm";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";
import {getManagerEventPositions} from "@/lib/eventPosition";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Page({params}: { params: Promise<{ id: string }> }) {
    const session = await verifyPagePermission(isEventStaff);

    const {id} = await params;

    const [event, positions, users] = await Promise.all([
        prisma.event.findUnique({
            where: {
                id,
            },
        }),
        getManagerEventPositions(id),
        getRosteredUserOptions(),
    ]);

    if (!event) {
        notFound();
    }

    const currentUser = {id: session.user.id, timezone: session.user.timezone,};

    return (
        <Stack spacing={2}>
            { event.archived && <ArchivedAlert /> }
            { event.hidden && !event.archived && <HiddenAlert /> }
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
                    <OpsPlanForm event={event} admin currentUser={currentUser} allUsers={users} />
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
                    <Typography variant="h6" gutterBottom>Manually Assign Controller</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <EventPositionRequestForm event={event} admin currentUser={currentUser} allUsers={users} />
                </AccordionDetails>
            </Accordion>

            <EventPositionsTable event={event} positions={positions} />

            <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6" gutterBottom>OPS Plan Preview</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Paper elevation={2} sx={{ p: 4 }}>
                        <OpsPlanView eventId={event.id}/>
                    </Paper>
                </AccordionDetails>
            </Accordion>
        </Stack>
    );
}
