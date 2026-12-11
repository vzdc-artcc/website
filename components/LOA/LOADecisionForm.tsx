'use client';
import React from 'react';
import {Button, Stack} from "@mui/material";
import {Check, Close} from "@mui/icons-material";
import {approveLoa, denyLoa} from "@/actions/loa";
import {toast} from "react-toastify";

export default function LoaDecisionForm({loaId}: { loaId: string, }) {

    const handleApprove = async () => {
        const result = await approveLoa(loaId);
        if (result.errors) {
            toast(result.errors.map((e) => e.message).join('. '), {type: "error"});
            return;
        }
        toast("LOA Approved", {type: "success"});
    }

    const handleDeny = async () => {
        const result = await denyLoa(loaId);
        if (result.errors) {
            toast(result.errors.map((e) => e.message).join('. '), {type: "error"});
            return;
        }
        toast("LOA Denied", {type: "success"});
    }

    return (
        <Stack direction={{xs: 'column', md: 'row'}} spacing={2}>
            <Button variant="contained" size="large" color="success" startIcon={<Check/>}
                    onClick={handleApprove}>Approve</Button>
            <Button variant="contained" size="large" color="error" startIcon={<Close/>}
                    onClick={handleDeny}>Deny</Button>
        </Stack>
    );
}