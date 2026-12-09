import React from 'react';
import {Alert} from "@mui/material";
import prisma from "@/lib/db";
import {BUFFER_TIME} from "@/lib/training";

export default async function DoubleBookingAlert() {
    const numDoubleBookedAppointments = await prisma.trainingAppointment.count({
        where: {
            start: {
                gte: new Date(),
            },
            doubleBooking: true,
        },
    });

    if (numDoubleBookedAppointments === 0) {
        return null;
    }

    return (
        <Alert severity="warning">There are one or more double booked training
            appointments scheduled. Check the calendar for appointments prefixed
            with &apos;(DB)&apos; and
            consider rescheduling.<br/>Appointment Buffer Time: {BUFFER_TIME} minutes</Alert>
    );
}
