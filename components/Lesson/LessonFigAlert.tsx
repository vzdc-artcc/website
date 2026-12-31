import React from 'react';
import {Alert, AlertTitle} from "@mui/material";
import {Lock} from "@mui/icons-material";

// also shown by the loading state, so the guide does not move down when it arrives
export default function LessonFigAlert() {
    return (
        <Alert severity="warning" icon={<Lock fontSize="inherit"/>}>
            <AlertTitle>This is an internal document intended for training staff only.</AlertTitle>
            Unauthorized sharing of this document may result in disciplinary action.
        </Alert>
    );
}
