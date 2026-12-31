import React from 'react';
import {Alert, AlertTitle} from "@mui/material";
import {Lock} from "@mui/icons-material";

// also shown by the loading state, so the guide does not move down when it arrives
export default function LessonFigAlert() {
    return (
        <Alert severity="warning" icon={<Lock fontSize="inherit"/>}>
            <AlertTitle>Training staff only</AlertTitle>
            Do not share this guide with students or anyone outside the active training staff.
        </Alert>
    );
}
