'use client';
import React, {useEffect} from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {fetchWelcomeMessages} from "@/actions/welcome-messages";
import {Box, Button, Typography} from "@mui/material";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import {ArrowForward} from "@mui/icons-material";
import OnboardingLoading from "@/components/Onboarding/OnboardingLoading";

export default function OnboardingStart({user, moveNext,}: OnboardingStepProps) {

    const [welcomeMessage, setWelcomeMessage] = React.useState<string | null>(null);

    useEffect(() => {
        fetchWelcomeMessages().then((messages) => {
            if (messages) {
                if (user.controllerStatus === 'HOME') {
                    setWelcomeMessage(messages.homeText || "No welcome message; please inform the web team.  You may continue to the next step.");
                } else if (user.controllerStatus === 'VISITOR') {
                    setWelcomeMessage(messages.visitorText || "No welcome message; please inform the web team.  You may continue to the next step.");
                } else {
                    setWelcomeMessage(null);
                }
            } else {
                setWelcomeMessage("No welcome message; please inform the web team.  You may continue to the next step.");
            }
        });
    }, []);

    return (
        <>
            <Box sx={{width: '100%',}}>
                <Typography variant="h5" gutterBottom>Hi {user.firstName},</Typography>
                <OnboardingLoading show={!welcomeMessage}>
                    <MarkdownContent>{welcomeMessage}</MarkdownContent>
                </OnboardingLoading>
            </Box>
            <Box>
                <Button variant="contained" onClick={moveNext} endIcon={<ArrowForward/>} loading={!welcomeMessage}>Get
                    Started</Button>
            </Box>
        </>

    );
}