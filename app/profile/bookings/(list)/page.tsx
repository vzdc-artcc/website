import React from 'react';
import {Button, Card, CardContent, Stack, Typography} from "@mui/material";
import {fetchAtcBookings} from "@/lib/atcBookingApi";
import AtcBookingTable from "@/components/AtcBooking/AtcBookingTable";
import {Add} from "@mui/icons-material";
import Link from "next/link";
import {verifyPagePermission} from "@/lib/permissions";
import {MAX_ATC_BOOKINGS} from "@/lib/atcBooking";

export default async function Page() {
    const session = await verifyPagePermission();

    const bookings = await fetchAtcBookings(session.user.cid);

    return (
        <Card>
            <CardContent>
                <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                        alignItems: "center",
                        justifyContent: "space-between"
                    }}>
                    <Typography variant="h5" gutterBottom>Your ATC Bookings</Typography>
                    {Array.isArray(bookings) && bookings.length < MAX_ATC_BOOKINGS &&
                        <Link href="/profile/bookings/new" style={{textDecoration: 'none', color: 'inherit',}}>
                            <Button variant="contained" size="large" startIcon={<Add/>}>New ATC Booking</Button>
                        </Link>}
                </Stack>

                {typeof bookings === 'string' ? <Typography color="error">{bookings}</Typography> :
                    <AtcBookingTable bookings={bookings} timeZone={session.user.timezone}/>}
            </CardContent>
        </Card>
    );
}
