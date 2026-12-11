'use client';
import React, {useEffect} from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {fetchAdminDocs} from "@/actions/files";
import {Alert, Box, Button, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {ArrowBack, Check, OpenInNew} from "@mui/icons-material";
import OnboardingLoading from "@/components/Onboarding/OnboardingLoading";
import {getFileUrl} from "@/lib/files";

export default function OnboardingTrainingOrder({moveNext, moveBack,}: OnboardingStepProps) {

    const [adminDocs, setAdminDocs] = React.useState<{ goap?: string, trainingOrder?: string } | null>(null);

    useEffect(() => {
        setTimeout(() => {
            fetchAdminDocs().then(setAdminDocs);
        }, 1000);
    }, []);

    return (
        <>
            <Stack direction="column" spacing={2} sx={{width: '100%',}}>
                <Typography variant="h5">Training Order</Typography>
                <Typography>The Training Order prescribes the policy and procedures for all aspects of controller
                    training, certification, and endorsement.</Typography>
                <OnboardingLoading show={!adminDocs} size={25}>
                    {!adminDocs?.trainingOrder &&
                        <Typography>No Training Order found; contact the web team.</Typography>}
                    {adminDocs?.trainingOrder &&
                        <Link target="_blank" href={getFileUrl(adminDocs.trainingOrder)}
                              style={{color: 'inherit',}}><Typography>Click here to view the
                            Training Order. <OpenInNew fontSize="inherit"/></Typography></Link>}
                </OnboardingLoading>
                <Alert severity="warning">Please ensure you review and understand the Training Order prior to
                    participating in any facility training, as unfamiliarity with its policies does not exempt you from
                    compliance.</Alert>
                <Typography>By selecting "I Agree" or maintaining membership with the facility, you agree to abide by
                    all provisions of the Training Order.</Typography>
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