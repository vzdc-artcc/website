'use client';
import React from 'react';
import dayGridPlugin from "@fullcalendar/daygrid";
import FullCalendar from "@fullcalendar/react";
import TrainingAppointmentInformationDialog
    from "@/components/TrainingAppointment/TrainingAppointmentInformationDialog";
import {AdapterDayjs} from "@mui/x-date-pickers/AdapterDayjs";
import {LocalizationProvider} from "@mui/x-date-pickers";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import {getAppointmentEnd, TrainingAppointmentInformation} from "@/lib/training";

dayjs.extend(utc);
dayjs.extend(timezone);

export default function TrainingAppointmentCalendar({appointments, isTrainingStaff, timeZone}: {
    appointments: TrainingAppointmentInformation[],
    isTrainingStaff: boolean,
    timeZone: string,
}) {

    const [openId, setOpenId] = React.useState<string | null>(null);
    const openAppointment = appointments.find((a) => a.id === openId);

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
            {openAppointment && <TrainingAppointmentInformationDialog
                timeZone={timeZone}
                isTrainingStaff={isTrainingStaff}
                trainingAppointment={openAppointment} manualOpen
                onClose={() => setOpenId(null)}/>}
            <FullCalendar
                plugins={[dayGridPlugin]}
                timeZone="UTC"
                editable={false}
                events={appointments.map((a) => {

                    // the calendar is in UTC, so the start is moved by the user's offset to show it in their timezone
                    const start = dayjs.utc(a.start).add(dayjs.utc(a.start).tz(timeZone).utcOffset(), 'minute').toDate();

                    return {
                        id: a.id,
                        title: `${a.doubleBooking ? '(DB)' : ''} ${a.student.fullName}`,
                        start,
                        end: getAppointmentEnd(start, a.lessons),
                        color: getRatingColor(a.student.rating),
                    };
                })}
                eventClick={(info) => {
                    setOpenId(openId === info.event.id ? null : info.event.id);
                }}
                buttonText={{
                    today: "Today"
                }}
            />
        </LocalizationProvider>

    );

}

const getRatingColor = (rating: number) => {
    switch (rating) {
        case 1:
            return '#66bb6a';
        case 2:
            return '#f44336';
        case 3:
            return '#36d1e7';
        case 4:
            return '#cd8dd8';
        case 5:
            return '#e6af34';
        default:
            return 'darkgray';
    }
}
