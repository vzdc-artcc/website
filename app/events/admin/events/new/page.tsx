import EventForm from "@/components/Event/EventForm";
import { Card, CardContent, Typography } from "@mui/material";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isEventStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New Event</Typography>
                <EventForm />
            </CardContent>
        </Card>
    );
}