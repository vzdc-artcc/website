import React from 'react';
import {Box, Card, CardContent, FormControlLabel, Switch} from "@mui/material";
import TrainingAppointmentCalendar from "@/components/TrainingAppointment/TrainingAppointmentCalendar";
import prisma from "@/lib/db";
import Link from "next/link";
import {isTaOrAta, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {appointmentInformationInclude} from "@/lib/training";

export default async function Page({searchParams}: { searchParams: Promise<{ you: string, }>, }) {

    const session = await verifyPagePermission(isTrainingStaff);

    const filterBy = (await searchParams).you === 'true' ? session.user.id : undefined;

    const appointments = await prisma.trainingAppointment.findMany({
        include: appointmentInformationInclude,
        where: {
            trainerId: filterBy,
        },
    });

    return (
        <Card>
            <CardContent>
                <Box sx={{mb: 2,}}>
                    <Link href={`/training/calendar?you=${filterBy ? 'false' : 'true'}`}
                          style={{color: 'inherit', textDecoration: 'none'}}>
                        <FormControlLabel control={<Switch checked={!!filterBy}/>} label="Only show my appointments"/>
                    </Link>
                </Box>
                <TrainingAppointmentCalendar timeZone={session.user.timezone} appointments={appointments}
                                             isTrainingStaff={isTaOrAta(session.user)}/>
            </CardContent>
        </Card>
    );
}
