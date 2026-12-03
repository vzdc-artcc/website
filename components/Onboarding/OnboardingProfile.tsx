'use client';
import React from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {Alert, Box, Button, Stack, Typography} from "@mui/material";
import ProfileEditCard from "@/components/Profile/ProfileEditCard";
import {ArrowBack, ArrowForward} from "@mui/icons-material";

export default function OnboardingProfile({user, moveNext, moveBack}: OnboardingStepProps) {

    return (
        <>
            <Stack direction="column" spacing={2} sx={{width: '100%',}}>
                <Typography variant="h5">Customize Your Profile</Typography>
                <Alert severity="warning">Make sure that your timezone is set correctly. All times not ending with a 'z'
                    are in the timezone that is selected below, which include events and training appointments.</Alert>
                <ProfileEditCard user={user} sessionUser={user}/>
                <Alert severity="info">Ensure you pressed <b>'Save'</b> above if you made any changes before continuing.</Alert>
            </Stack>
            <Box>
                <Button variant="outlined" color="inherit" startIcon={<ArrowBack/>} onClick={moveBack}
                        sx={{mr: 2,}}>Back</Button>
                <Button variant="contained" startIcon={<ArrowForward/>} onClick={moveNext}>Next</Button>
            </Box>

        </>
    );
}