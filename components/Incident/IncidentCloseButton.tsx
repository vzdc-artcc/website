'use client'
import React from 'react';
import {Button} from "@mui/material";
import {closeIncident} from "@/actions/incident";
import {toast} from "react-toastify";
import {Check} from "@mui/icons-material";

export default function IncidentCloseButton({incidentId, onClose,}: { incidentId: string, onClose?: () => void, }) {

    const handleClick = async () => {
        const {errors} = await closeIncident(incidentId);
        if (errors) {
            toast(errors.map((e) => e.message).join('. '), {type: 'error'});
            return;
        }

        toast('Incident closed successfully.', {type: 'success'});
        onClose?.();
    }

    return (
        <Button variant="contained" size="large" color="warning" startIcon={<Check/>} onClick={handleClick}>
            Close Report
        </Button>
    );
}