'use client';
import React, {useEffect, useState} from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {canRequestTraining} from "@/actions/trainingAssignmentRequest";
import {Box, Button, CircularProgress, Stack, Typography} from "@mui/material";
import AssignedTrainerRequestButton from "@/components/Profile/AssignedTrainerRequestButton";
import {ArrowBack, ArrowForward} from "@mui/icons-material";

export default function OnboardingTraining({user, moveNext, moveBack}: OnboardingStepProps) {

    const [hasRequest, setHasRequest] = useState<boolean | null>(null);

    useEffect(() => {
        canRequestTraining(user.id).then((result) => {
            setHasRequest(result);
        });
    }, [user]);

    if (hasRequest === null) {
        return <CircularProgress/>;
    }

    return (
        <>
            <Stack direction="column" spacing={2} sx={{width: '100%',}}>
                <Typography variant="h5">Training Assignment Request</Typography>
                {!hasRequest && <Box>
                    <Typography>You do not already have a training assignment request submitted or a training
                        assignment, so you
                        can request one below.</Typography>
                    <Typography>Your position in the queue and an estimated wait time will appear in your
                        profile.</Typography>
                    <br/>
                    <AssignedTrainerRequestButton/>
                </Box>}
                {hasRequest && <Box>
                    <Typography>You already have a training assignment request submitted or a training assignment, so
                        you cannot
                        request another one. You can view the status of your request in your profile.</Typography>
                </Box>}
            </Stack>
            <Box>
                <Button variant="outlined" color="inherit" startIcon={<ArrowBack/>} onClick={moveBack}
                        sx={{mr: 2,}}>Back</Button>
                <Button variant="contained" startIcon={<ArrowForward/>} onClick={moveNext}>Next</Button>
            </Box>
        </>
    );
}