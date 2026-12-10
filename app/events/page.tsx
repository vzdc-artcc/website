import React from 'react';
import Image from 'next/image';
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Box,
    Card,
    CardContent,
    Container,
    Link,
    Stack,
    Typography
} from "@mui/material";
import {Metadata} from "next";
import EventCalendar from '@/components/Events/EventCalendar';
import prisma from '@/lib/db';
import {formatZuluDate} from '@/lib/date';
import Placeholder from '@/public/img/logo_large.png';
import {ExpandMore} from '@mui/icons-material';
import {getSession} from "@/lib/permissions";
import {getFileUrl} from "@/lib/files";

export const metadata: Metadata = {
    title: 'Events | vZDC',
    description: 'vZDC events page',
};

export default async function Page() {

    const [events, session] = await Promise.all([
        prisma.event.findMany({
            where: {
                hidden: false,
            },
            select: {
                id: true,
                name: true,
                type: true,
                start: true,
                end: true,
                bannerKey: true,
                featuredFields: true,
            },
            orderBy: {
                start: 'asc',
            },
        }),
        getSession(),
    ]);

    return (
        <Container maxWidth="lg">
            <Accordion sx={{ mb: 2, }}>
                <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="h6">Upcoming Events - Legend</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Stack direction="column" spacing={2} sx={{mt: 1,}}>
                        <Typography
                            sx={{
                                color: "#f44336",
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Home</Typography>
                        <Typography
                            sx={{
                                color: "#cd8dd8",
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Support/Optional</Typography>
                        <Typography
                            sx={{
                                color: "#834091",
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Support/Required</Typography>
                        <Typography
                            sx={{
                                color: "#36d1e7",
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Friday Night Operations</Typography>
                        <Typography
                            sx={{
                                color: "#e6af34",
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Saturday Night Operations</Typography>
                        <Typography
                            sx={{
                                color: "#66bb6a",
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Group Flight</Typography>
                        <Typography
                            sx={{
                                color: 'darkgray',
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Training</Typography>
                    </Stack>
                </AccordionDetails>
            </Accordion>
            <Card>
                <CardContent>
                    <EventCalendar events={events} timeZone={session?.user.timezone || 'America/New_York'}/>
                </CardContent>
            </Card>
            {events.length > 0 && <Typography variant="h6" sx={{my: 2,}}>List View</Typography>}
            <Stack direction="column" spacing={2}>
                {events.slice(0, 10).map((event) => (
                    <Card key={event.id}>
                        <CardContent>
                            <Link href={`/events/${event.id}`} style={{color: 'inherit', textDecoration: 'none',}}>
                                <Box sx={{position: 'relative', width: '100%', minHeight: 200,}}>
                                    <Image src={event.bannerKey ? getFileUrl(event.bannerKey) : Placeholder}
                                           alt={event.name} fill style={{objectFit: 'contain'}}/>
                                </Box>
                            </Link>
                            <Typography variant="h5">{event.name}</Typography>
                            <Typography
                                variant="subtitle2">{formatZuluDate(event.start)} - {formatZuluDate(event.end).substring(9)}</Typography>
                            <Typography variant="subtitle2">{event.featuredFields.join(', ')}</Typography>
                        </CardContent>
                    </Card>
                ))}
            </Stack>
        </Container>
    );

}