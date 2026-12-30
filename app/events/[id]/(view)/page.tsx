import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {
    Alert,
    Box,
    Card,
    CardContent,
    Container,
    Grid,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from "@mui/material";
import Image from "next/image";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import Placeholder from "@/public/img/logo_large.png";
import {formatTimezoneDate, formatZuluDate} from '@/lib/date';
import {getSession} from '@/lib/permissions';
import EventPositionRequestForm from '@/components/EventPosition/EventPositionRequestForm';
import {getFileUrl} from "@/lib/files";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    const [session, params] = await Promise.all([getSession(), props.params]);

    const {id} = params;

    const event = await prisma.event.findUnique({
        where: {
            id,
            hidden: false,
        },
    });

    if (!event) {
        notFound();
    }

    const imageUrl = event.bannerKey && getFileUrl(event.bannerKey);

    // only logged in users see positions
    const [eventPosition, otherEventPositions] = session ? await Promise.all([
        prisma.eventPosition.findUnique({
            where: {
                eventId_userId: {
                    eventId: event.id,
                    userId: session.user.id,
                },
            },
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        }),
        prisma.eventPosition.findMany({
            where: {
                eventId: event.id,
                userId: {
                    not: session.user.id,
                },
                published: true,
            },
            orderBy: {
                user: {
                    lastName: 'asc',
                },
            },
            select: {
                id: true,
                finalPosition: true,
                finalStartTime: true,
                finalEndTime: true,
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        }),
    ]) : [null, []];

    const allPositions = eventPosition?.published ? [...otherEventPositions, eventPosition] : otherEventPositions;

    return (
        <Container maxWidth="md">
            <Stack direction="column" spacing={2}>
                <Card>
                    <CardContent>
                        <Grid container columns={2} spacing={2}>
                            <Grid size={2}>
                                <Box sx={{position: 'relative', width: '100%', minHeight: 400,}}>
                                    <Image
                                        src={imageUrl || Placeholder}
                                        alt={event.name} priority fill style={{objectFit: 'contain'}}/>
                                </Box>
                            </Grid>
                            <Grid size={2}>
                                <Stack direction="column" spacing={1} sx={{mb: 4,}}>
                                    <Typography variant="h5">{event.name}</Typography>
                                    {session?.user && <Typography variant="subtitle1">
                                        {formatTimezoneDate(event.start, session?.user.timezone)}
                                        - {formatTimezoneDate(event.end, session?.user.timezone)}
                                    </Typography>}
                                    {!session?.user && <Typography variant="subtitle1">
                                        {formatZuluDate(event.start)}
                                        - {formatZuluDate(event.end)}
                                    </Typography>}
                                    <Typography
                                        variant="subtitle2">{event.featuredFields.join(" • ") || 'No fields'}</Typography>
                                </Stack>
                                <MarkdownContent>{event.description}</MarkdownContent>
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>
                { session?.user && session.user.controllerStatus !== 'NONE' && !session.user.noEventSignup && !eventPosition?.published && <Card>
                    <CardContent>
                        <Typography variant="h6" gutterBottom>Request Position</Typography>
                        {event.enableBufferTimes && <Alert severity="info" sx={{mb: 2,}}>
                            This event has buffer times enabled. You may request to sign up for an extended period
                            of <b>two hours before</b> and <b>two hours after the event</b>. By default, your requested
                            time will be the duration of the event, <b>NOT including the buffer times</b>.
                        </Alert>}
                        <EventPositionRequestForm event={event} eventPosition={eventPosition} currentUser={session.user} />
                    </CardContent>
                </Card> }
                { session?.user && session.user.controllerStatus !== 'NONE' && !session.user.noEventSignup && eventPosition?.published && <Card>
                    <CardContent>
                        <Typography variant="h6" gutterBottom>Your Position Assignment</Typography>
                        <Typography variant="h5" sx={{
                            textAlign: "center"
                        }}>{eventPosition.finalPosition}</Typography>
                        <Typography variant="subtitle2" gutterBottom
                                    sx={{
                                        textAlign: "center"
                                    }}>{formatTimezoneDate(eventPosition.finalStartTime || event.start, session.user.timezone)} - {formatTimezoneDate(eventPosition.finalEndTime || event.end, session.user.timezone)}</Typography>
                        <Typography
                            sx={{
                                textAlign: "center",
                                mb: 4
                            }}>{eventPosition.finalNotes}</Typography>
                        <Typography variant="caption">Contact the events team if you have any questions.</Typography>
                    </CardContent>
                </Card>}
                {session && <Card>
                    <CardContent>
                        <Typography variant="h6" gutterBottom>Published Positions</Typography>
                        {allPositions.length === 0 && <Typography>No positions have been published.</Typography>}
                        {allPositions.length > 0 && <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Controller</TableCell>
                                        <TableCell>Position</TableCell>
                                        <TableCell>Start</TableCell>
                                        <TableCell>End</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {allPositions.map((position) => (
                                        <TableRow key={position.id}>
                                            <TableCell>
                                                {position.user?.firstName} {position.user?.lastName}
                                            </TableCell>
                                            <TableCell>{position.finalPosition}</TableCell>
                                            <TableCell>{position.finalStartTime?.getTime() === event.start.getTime() ? 'EVENT' : formatTimezoneDate(position.finalStartTime || event.start, session.user.timezone)}</TableCell>
                                            <TableCell>{position.finalEndTime?.getTime() === event.end.getTime() ? 'EVENT' : formatTimezoneDate(position.finalEndTime || event.end, session.user.timezone)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>}
                    </CardContent>
                </Card>}
            </Stack>
        </Container>
    );
}

