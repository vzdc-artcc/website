'use client';
import React, {useEffect, useState} from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {fetchAdminDocs} from "@/actions/files";
import {Alert, Box, Button, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {ArrowBack, Check, OpenInNew} from "@mui/icons-material";
import OnboardingLoading from "@/components/Onboarding/OnboardingLoading";
import {getFileUrl} from "@/lib/files";

export default function OnboardingGoap({moveNext, moveBack,}: OnboardingStepProps) {

    const [adminDocs, setAdminDocs] = useState<{ goap?: string, trainingOrder?: string } | null>(null);

    useEffect(() => {
        setTimeout(() => {
            fetchAdminDocs().then(setAdminDocs);
        }, 1000);
    }, []);

    return (
        <>
            <Stack direction="column" spacing={2} sx={{width: '100%',}}>
                <Typography variant="h5">General Operating and Administrative Policy</Typography>
                <Typography>The General Operating and Administrative Policy (GOAP) prescribes policy for all
                    controllers, home or visiting.</Typography>
                <OnboardingLoading show={!adminDocs} size={25}>
                    {!adminDocs?.goap && <Typography>No GOAP found; contact the web team.</Typography>}
                    {adminDocs?.goap && <Link target="_blank" href={getFileUrl(adminDocs.goap)}
                                              style={{color: 'inherit',}}><Typography>Click here to view the
                        GOAP. <OpenInNew fontSize="inherit"/></Typography></Link>}
                </OnboardingLoading>
                <Alert severity="warning">Please ensure you review and understand the GOAP, as unfamiliarity with its
                    policies does not exempt you from compliance.</Alert>
                <Typography>By selecting "I Agree" or maintaining membership with the facility, you agree to all the
                    provisions in the GOAP.</Typography>
            </Stack>
            <Box>
                <Button variant="outlined" color="inherit" startIcon={<ArrowBack/>} onClick={moveBack}
                        sx={{mr: 2,}}>Back</Button>
                <Button variant="contained" startIcon={<Check/>} onClick={moveNext} loading={!adminDocs}>I
                    agree</Button>
            </Box>
        </>

    );
}