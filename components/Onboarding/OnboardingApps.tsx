'use client';
import React from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {Box, Button, Stack, Typography} from "@mui/material";
import {Apps, ArrowBack, Celebration} from "@mui/icons-material";

export default function OnboardingApps({moveNext, moveBack}: OnboardingStepProps) {

    return (
        <>
            <Stack direction="column" spacing={4} sx={{width: '100%',}}>
                <Typography variant="h5">Supplemental Tools and Applications</Typography>
                <Box>
                    <Typography variant="h6" gutterBottom>TeamSpeak & Discord</Typography>
                    <Typography>Information to join our Discord and TeamSpeak server is available after completing the
                        onboarding process by pressing the 'Community' button.</Typography>
                </Box>
                <Box>
                    <Typography variant="h6" gutterBottom>Information Display System (IDS)</Typography>
                    <Typography>The vZDC Information Display System (IDS) is the most important tool that controllers
                        working any position can use during their time on position. It provides almost anything a
                        controller may need while on position including, but not limited to, publications lookup, ATIS
                        information, weather information, a preferred route database, callsign lookup, checklists, TMU
                        information, departure release information, navigational charts, airport hours and tower
                        information, airport configurations, online positions, Special Use Airspace (SUA) management,
                        and conflict probing. It is highly encouraged that all controllers use IDS when controlling
                        regardless of rating or position.</Typography>
                </Box>
                <Box>
                    <Typography variant="h6" gutterBottom>Airspace Explorer (ASX)</Typography>
                    <Typography>The vZDC Airspace Explorer (ASX) is a learning tool intended to provide controllers with
                        a
                        greater understanding of radar sectors. Users can overlay sectors onto a map of the facility and
                        draw
                        route lines from US SIDs, STARs, and airways. In addition, users can import and export
                        configurations to share maps with each other. The ASX supports operation-dependant sectors. All
                        internal radar facilities are available in ASX along with external facilities that share an
                        immediate border with the facility. This include adjacent centers and TRACONs. The ASX is also
                        used to communicate enroute and TRACONs consolidation/split information to other facilities
                        during events.</Typography>
                </Box>
                <Box>
                    <Typography variant="h6" gutterBottom>Radar Video Map Viewer (RVM)</Typography>
                    <Typography>The vZDC Radar Video Map Viewer (RVM) lists all STARS GEOMAPs available for a given
                        facility along with corresponding map numbers and brightness groups. This allows radar
                        controllers to easily find and toggle maps without looking through STARS.</Typography>
                </Box>
                <Typography>As a rostered controller, you can access these applications by pressing the <Apps
                    fontSize="inherit"/> icon next to your profile.</Typography>
            </Stack>
            <Box>
                <Button variant="outlined" color="inherit" startIcon={<ArrowBack/>} onClick={moveBack}
                        sx={{mr: 2,}}>Back</Button>
                <Button variant="contained" startIcon={<Celebration/>} onClick={moveNext}>Finish Onboarding</Button>
            </Box>
        </>
    );
}