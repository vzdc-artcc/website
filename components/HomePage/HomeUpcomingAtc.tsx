import React from 'react';
import prisma from "@/lib/db";
import {Card, CardContent, Stack, Tooltip, Typography} from "@mui/material";
import {formatZuluDate, getDuration, getTimeIn} from "@/lib/date";
import {getRating} from "@/lib/vatsim";
import {fetchAtcBookings} from "@/lib/atcBookingApi";

// the api returns times as "YYYY-MM-DD HH:mm:ss" in UTC
const parseBookingDate = (date: string) => new Date(date.replace(" ", "T") + "Z");

const nameSelect = {
    cid: true,
    firstName: true,
    lastName: true,
    rating: true,
} as const;

export default async function HomeUpcomingAtc() {
    const atcBookings = await fetchAtcBookings();

    const now = new Date();
    const bookings = typeof atcBookings === 'string' ? [] : atcBookings
        .filter((booking) => parseBookingDate(booking.start) > now)
        .slice(0, 10);

    if (bookings.length === 0) {
        return <Typography>No upcoming ATC bookings</Typography>;
    }

    const [controllers, trainingAppointments] = await Promise.all([
        prisma.user.findMany({
            where: {
                cid: {
                    in: bookings.map((booking) => String(booking.cid)),
                },
            },
            select: nameSelect,
        }),
        prisma.trainingAppointment.findMany({
            where: {
                atcBookingId: {
                    in: bookings.filter((booking) => booking.type === 'training').map((booking) => String(booking.id)),
                },
            },
            select: {
                atcBookingId: true,
                student: {
                    select: nameSelect,
                },
            },
        }),
    ]);

    return (
        <Stack direction="column" spacing={1}>
            {bookings.map((booking) => {
                const start = parseBookingDate(booking.start);
                const controller = controllers.find((user) => user.cid === String(booking.cid));
                const student = trainingAppointments.find((appointment) => appointment.atcBookingId === String(booking.id))?.student;

                return (
                    <Card elevation={0} key={booking.id}>
                        <CardContent>
                            <Stack direction="row" spacing={1} sx={{
                                justifyContent: "space-between"
                            }}>
                                <Typography sx={{
                                    fontWeight: "bold"
                                }}>{booking.callsign}</Typography>
                                <Tooltip
                                    arrow
                                    title={`${formatZuluDate(start)} | Duration: ${getDuration(start, parseBookingDate(booking.end))}`}
                                >
                                    <Typography>{getTimeIn(start)}</Typography>
                                </Tooltip>
                            </Stack>

                            <Typography>
                                {controller?.firstName} {controller?.lastName} ({getRating(controller?.rating || 1)})
                            </Typography>

                            {booking.type === 'training' && (
                                <Typography variant="caption">
                                    Student:{' '}
                                    {student?.firstName}{' '}
                                    {student?.lastName}{' '}
                                    {getRating(student?.rating || 1)}
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                );
            })}
        </Stack>
    );
}
