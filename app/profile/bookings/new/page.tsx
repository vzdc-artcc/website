import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import AtcBookingForm from "@/components/AtcBooking/AtcBookingForm";
import ErrorCard from "@/components/Error/ErrorCard";
import {fetchAtcBookings} from "@/lib/atcBookingApi";
import {verifyPagePermission} from "@/lib/permissions";
import {MAX_ATC_BOOKINGS} from "@/lib/atcBooking";

export default async function Page() {
    const session = await verifyPagePermission();

    const bookings = await fetchAtcBookings(session.user.cid);

    if (typeof bookings === 'string') {
        return <ErrorCard heading="Error" message={bookings}/>;
    }

    if (bookings.length >= MAX_ATC_BOOKINGS) {
        return <ErrorCard heading="Too Many Bookings"
                          message={`You can have a maximum of ${MAX_ATC_BOOKINGS} bookings at any given time.`}/>;
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New ATC Booking</Typography>
                <AtcBookingForm user={{cid: session.user.cid, timezone: session.user.timezone,}}/>
            </CardContent>
        </Card>
    );
}
