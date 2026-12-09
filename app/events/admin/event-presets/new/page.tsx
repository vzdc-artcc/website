import EventPositionPresetForm from "@/components/EventPositionPreset/EventPositionPresetForm";
import { Card, CardContent, Typography } from "@mui/material";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isEventStaff);

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New Event Position Preset</Typography>
                <EventPositionPresetForm />
            </CardContent>
        </Card>
    );
}