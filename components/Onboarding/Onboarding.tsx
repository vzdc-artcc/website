'use client';
import React, {useEffect, useState} from 'react';
import {User} from "next-auth";
import {
    Box,
    Button,
    CircularProgress,
    Container,
    Dialog,
    DialogContent,
    Grid,
    Paper,
    Stack,
    Typography,
} from "@mui/material";
import Logo from "@/components/Logo/Logo";
import {completeOnboarding, fetchOnboardingState, updateOnboardingStep} from "@/actions/onboarding";
import BackgroundImage from "@/components/Hero/BackgroundImage";
import dynamic from "next/dynamic";
import {toast} from "react-toastify";
import {useRouter} from "next/navigation";
import {CloudDone} from "@mui/icons-material";
import {signOut} from "next-auth/react";
import {getSeniorStaff} from "@/actions/staff";
import OnboardingLoading from "@/components/Onboarding/OnboardingLoading";

export type OnboardingStepProps = {
    user: User,
    moveNext: () => void,
    moveBack: () => void,
}

const OnboardingStart = dynamic(() => import('./OnboardingStart'));
const OnboardingCheckUserInfo = dynamic(() => import('./OnboardingCheckUserInfo'));
const OnboardingGoap = dynamic(() => import('./OnboardingGoap'));
const OnboardingTrainingOrder = dynamic(() => import('./OnboardingTrainingOrder'));
const OnboardingCheckRosterInfo = dynamic(() => import('./OnboardingCheckRosterInfo'));
const OnboardingProfile = dynamic(() => import('./OnboardingProfile'));
const OnboardingTraining = dynamic(() => import('./OnboardingTraining'));
const OnboardingFinalNotes = dynamic(() => import('./OnboardingApps'));
const OnboardingOtherAdminDocs = dynamic(() => import('./OnboardingOtherAdminDocs'));

const totalSteps = 9;

const getOnboardingComponent = (step: number, user: User, moveNext: () => void, moveBack: () => void): React.ReactNode | null => {

    const params = {user, moveNext, moveBack};

    const steps = [
        <OnboardingStart {...params} />,
        <OnboardingCheckUserInfo {...params} />,
        <OnboardingGoap {...params} />,
        <OnboardingTrainingOrder {...params} />,
        <OnboardingOtherAdminDocs {...params} />,
        <OnboardingCheckRosterInfo {...params} />,
        <OnboardingProfile {...params} />,
        <OnboardingTraining {...params} />,
        <OnboardingFinalNotes {...params} />,
    ]

    if (step >= 0 && step < steps.length) {
        return steps[step];
    } else {
        if (step >= steps.length) {
            return steps[steps.length - 1];
        }
        return null;
    }
}

export default function Onboarding({user,}: {
    user: User,
}) {

    const [open, setOpen] = useState(false);
    const [onboardingState, setOnboardingState] = useState<number>(-1);
    const [error, setError] = useState<string | null>(null);
    const [staffInfo, setStaffInfo] = useState<{
        atm: string | null,
        datm: string | null,
        ta: string | null
    } | null>(null);
    const router = useRouter();

    useEffect(() => {
        setOpen(user.showWelcomeMessage);
    }, [user]);

    useEffect(() => {
        if (open) {
            fetchOnboardingState(user.id).then(setOnboardingState).catch((error) => {
                console.error('Error fetching onboarding state:', error);
                setError('Failed to fetch onboarding state. Please try again later or contact the web team.');
            });

            setTimeout(() => {
                getSeniorStaff().then(setStaffInfo).catch((error) => {
                    console.error('Error fetching onboarding state:', error);
                    setError('Failed to fetch onboarding state. Please try again later or contact the web team.');
                });
            }, 1000);
        }

    }, [open]);

    const moveNext = () => {
        if (onboardingState + 1 >= totalSteps) {
            completeOnboarding(user.id).then(() => {
                router.push('/profile/overview');
                toast.success('Onboarding complete! Welcome to the facility!');
                setOpen(false);
            });
            return;
        }

        updateOnboardingStep(user.id, onboardingState + 1).then((s) => {
            setOnboardingState(s);
        }).catch((error) => {
            console.error('Error updating onboarding step:', error);
            setError('Failed to update onboarding step. Please try again later or contact the web team.');
        });
    }

    const moveBack = () => {
        updateOnboardingStep(user.id, onboardingState - 1).then((s) => {
            setOnboardingState(s);
        }).catch((error) => {
            console.error('Error updating onboarding step:', error);
            setError('Failed to update onboarding step. Please try again later or contact the web team.');
        });
    }

    return (
        <Dialog open={open} fullScreen>
            <DialogContent sx={{
                py: {xs: 2, md: 4},
                px: 0,
                overflow: 'hidden',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
            }}>
                <Box>
                    <BackgroundImage/>
                </Box>
                <Container maxWidth="lg" sx={{
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                }}>
                    <Stack
                        direction="column"
                        spacing={2}
                        sx={{
                            p: 2,
                            height: '100%',
                            overflow: 'hidden',
                        }}
                    >
                        {/* Top Header Paper - Fixed */}
                        <Paper sx={{p: 2, flexShrink: 0}}>
                            <Grid container columns={10} spacing={2}>
                                <Grid size={{xs: 10, lg: 3}}>
                                    <Box>
                                        <Logo/>
                                    </Box>
                                    <Typography sx={{fontWeight: 'bold', mt: 1}}>
                                        {user.fullName}{' '}
                                        <Button
                                            variant="outlined"
                                            color="info"
                                            size="small"
                                            onClick={() => {
                                                signOut({
                                                    callbackUrl: '/',
                                                }).then();
                                            }}
                                            sx={{ml: 1}}
                                        >
                                            Logout
                                        </Button>
                                    </Typography>
                                    <Typography variant="caption">
                                        Onboarding Progress: {onboardingState + 1}/{totalSteps} <CloudDone
                                        fontSize="inherit"/>
                                    </Typography>
                                </Grid>
                                <Grid size={{xs: 10, sm: 5, lg: 2}}>
                                    <Typography sx={{fontWeight: 'bold'}}>Air Traffic Manager</Typography>
                                    <OnboardingLoading show={!staffInfo} size={15}>
                                        <Typography><i>{staffInfo?.atm || 'N/A'}</i></Typography>
                                    </OnboardingLoading>
                                </Grid>
                                <Grid size={{xs: 10, sm: 5, lg: 3}}>
                                    <Typography sx={{fontWeight: 'bold'}}>Deputy Air Traffic Manager</Typography>
                                    <OnboardingLoading show={!staffInfo} size={15}>
                                        <Typography><i>{staffInfo?.datm || 'N/A'}</i></Typography>
                                    </OnboardingLoading>
                                </Grid>
                                <Grid size={{xs: 10, sm: 5, lg: 2}}>
                                    <Typography sx={{fontWeight: 'bold'}}>Training Administrator</Typography>
                                    <OnboardingLoading show={!staffInfo} size={15}>
                                        <Typography><i>{staffInfo?.ta || 'N/A'}</i></Typography>
                                    </OnboardingLoading>
                                </Grid>
                            </Grid>
                        </Paper>

                        <Paper
                            sx={{
                                p: 2,
                                // flex: 1,
                                minHeight: 0,
                                overflowY: 'auto',
                            }}
                        >
                            {!error && onboardingState < 0 && <CircularProgress/>}
                            {error && <Box sx={{color: 'error.main'}}>{error}</Box>}
                            <Stack direction="column" spacing={4} sx={{alignItems: 'flex-end'}}>
                                {onboardingState >= 0 && getOnboardingComponent(onboardingState, user, moveNext, moveBack)}
                            </Stack>
                        </Paper>

                        <Paper sx={{p: 1, flexShrink: 0}}>
                            <Typography>
                                Questions? Email <code>staff@vzdc.org</code> and include your VATSIM CID.
                            </Typography>
                        </Paper>
                    </Stack>
                </Container>
            </DialogContent>
        </Dialog>
    )
}