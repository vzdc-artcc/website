'use client';
import React, {useEffect} from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {Box, Button, Stack, Typography} from "@mui/material";
import OnboardingLoading from "@/components/Onboarding/OnboardingLoading";
import Link from "next/link";
import {ArrowBack, Check, OpenInNew} from "@mui/icons-material";
import {fetchOnboardingFiles} from "@/actions/files";
import {getFileUrl} from "@/lib/files";

export default function OnboardingOtherAdminDocs({moveNext, moveBack,}: OnboardingStepProps) {

    const [files, setFiles] = React.useState<{ name: string, files: { name: string, key: string, }[] }[] | null>(null);

    useEffect(() => {
        setTimeout(() => {
            fetchOnboardingFiles().then(setFiles);
        }, 1000);
    }, []);

    return (
        <>
            <Stack direction="column" spacing={2} sx={{width: '100%',}}>
                <Typography variant="h5">SOPs, LOAs, and Other Publications</Typography>
                <Typography>The following documents may apply to specific control positions. You must review and be
                    familiar with all relevant documentation prior to staffing a position. You are not required to read
                    these now.</Typography>
                <OnboardingLoading show={!files} size={25}>
                    {files?.length === 0 && <Typography>No publications found; contact the web team.</Typography>}
                    <ul>
                        {files?.map((fileGroup) => (
                            <li key={fileGroup.name}>
                                <Typography variant="subtitle1">{fileGroup.name}</Typography>
                                <ul>
                                    {fileGroup.files.map((file) => (
                                        <li key={file.key}>
                                            <Link target="_blank" href={getFileUrl(file.key)}
                                                  style={{color: 'inherit',}}>
                                                <Typography>{file.name} <OpenInNew fontSize="inherit"/></Typography>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </OnboardingLoading>
                <Typography>By selecting "I Agree" or maintaining membership with the facility, you agree to abide by
                    the relevant policies for any position you control.</Typography>
            </Stack>
            <Box>
                <Button variant="outlined" color="inherit" startIcon={<ArrowBack/>} onClick={moveBack}
                        sx={{mr: 2,}}>Back</Button>
                <Button variant="contained" startIcon={<Check/>} onClick={moveNext}>I agree</Button>
            </Box>
        </>
    );
}