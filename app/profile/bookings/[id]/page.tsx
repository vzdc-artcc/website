import React from 'react';
import {fetchAtcBooking} from "@/lib/atcBookingApi";
import {notFound} from "next/navigation";
import {Card, CardContent, Typography} from "@mui/material";
import AtcBookingForm from "@/components/AtcBooking/AtcBookingForm";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page({params}: { params: Promise<{ id: string }> }) {
    const session = await verifyPagePermission();

    const {id} = await params;

    const booking = await fetchAtcBooking(Number(id));

    // only your own bookings can be edited here
    if (typeof booking === 'string' || !booking || Number(booking.cid) !== Number(session.user.cid)) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>Edit ATC Booking</Typography>
                <AtcBookingForm user={{cid: session.user.cid, timezone: session.user.timezone,}} booking={booking}/>
            </CardContent>
        </Card>
    );
}
