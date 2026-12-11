import React from 'react';
import AtcBookingsCalendar from "@/components/AtcBooking/AtcBookingsCalendar";
import {getSession} from "@/lib/permissions";
import {fetchAtcBookings} from "@/lib/atcBookingApi";
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Card,
    CardContent,
    Container,
    Stack,
    Typography
} from "@mui/material";
import {ExpandMore} from "@mui/icons-material";

export default async function Page() {

    const [session, atcBookings] = await Promise.all([getSession(), fetchAtcBookings()]);

    return (
        <Container maxWidth="lg">
            <Accordion sx={{mb: 2,}}>
                <AccordionSummary expandIcon={<ExpandMore/>}>
                    <Typography variant="h6">ATC Bookings - Legend</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Stack direction="column" spacing={2} sx={{mt: 1,}}>
                        <Typography
                            sx={{
                                color: 'cyan',
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Booking</Typography>
                        <Typography
                            sx={{
                                color: 'red',
                                fontWeight: "bold",
                                p: 1,
                                border: 1
                            }}>Training</Typography>
                    </Stack>
                </AccordionDetails>
            </Accordion>
            <Card>
                <CardContent>
                    <AtcBookingsCalendar bookings={Array.isArray(atcBookings) ? atcBookings : []}
                                         timeZone={session?.user.timezone || 'America/New_York'}/>
                </CardContent>
            </Card>
        </Container>
    );
}