'use client';
import React, {useState} from 'react';
import {Done} from "@mui/icons-material";
import {completeProgression} from "@/actions/progressionAssignment";
import {Button} from "@mui/material";

export default function ProgressionCompleteButton() {

    const [loading, setLoading] = useState(false);

    const handleClick = () => {
        setLoading(true);
        completeProgression().then(() => setLoading(false));
    }

    return (
        <Button variant="contained" size="large" color="success" startIcon={<Done/>} loading={loading}
                onClick={handleClick}>Complete Progression</Button>
    );
}