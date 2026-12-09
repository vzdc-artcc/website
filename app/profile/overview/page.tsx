import React, {Suspense} from 'react';
import {Alert, Button, Card, CardActions, CardContent, Chip, Grid, Stack, Typography} from "@mui/material";
import ProfileCard from "@/components/Profile/ProfileCard";
import CertificationsCard from "@/components/Profile/CertificationsCard";
import FeedbackCard from "@/components/Profile/FeedbackCard";
import TrainingCard, {TrainingCardSkeleton} from "@/components/Profile/TrainingCard";
import LinksCard from "@/components/Profile/LinksCard";
import EventsCard from "@/components/Profile/EventsCard";
import prisma from "@/lib/db";
import LoaDeleteButton from "@/components/LOA/LoaDeleteButton";
import Link from "next/link";
import {Edit} from "@mui/icons-material";
import {LOAStatus} from "@/generated/prisma/client";
import AssignedTrainersCard from "@/components/Profile/AssignedTrainersCard";
import ProgressionCard from "@/components/Profile/ProgressionCard";
import {formatTimezoneDate, getTimeIn} from "@/lib/date";
import CompletePreparationButton from "@/components/TrainingAppointment/CompletePreparationButton";
import SessionJoinInstructionsButton from "@/components/TrainingAppointment/SessionJoinInstructionsButton";
import {verifyPagePermission} from "@/lib/permissions";
import {getLessonsDuration} from "@/lib/training";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default async function Page() {

    const session = await verifyPagePermission();

    const user = session.user;

    const nowMinus15Minutes = new Date(Date.now() - 15 * 60 * 1000);

    const [loa, trainingAppointment] = await Promise.all([
        prisma.lOA.findFirst({
            where: {
                userId: user.id,
                status: {
                    not: "INACTIVE",
                },
            },
        }),
        prisma.trainingAppointment.findFirst({
            where: {
                studentId: user.id,
                start: {
                    gte: nowMinus15Minutes,
                },
            },
            orderBy: {
                start: "asc",
            },
            include: {
                additionalTrainers: {
                    include: {
                        trainer: {
                            select: {
                                fullName: true,
                            },
                        },
                    },
                },
                trainer: {
                    select: {
                        fullName: true,
                    },
                },
                lessons: {
                    select: {
                        id: true,
                        identifier: true,
                        name: true,
                        duration: true,
                        traineePreparation: true,
                    },
                },
            }
        }),
    ]);

    const getLoaColor = (status: LOAStatus) => {
        switch (status) {
            case "APPROVED":
                return "success";
            case "DENIED":
                return "error";
            case "PENDING":
                return "warning";
            default:
                return "info";
        }
    }

    return (
        <Grid container columns={6} spacing={2}>
            <Grid size={6}>
                <Typography variant="h4">Your Profile</Typography>
            </Grid>
            {trainingAppointment && <Grid size={6}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Training
                            Appointment: {[trainingAppointment.trainer, ...trainingAppointment.additionalTrainers.map((at) => at.trainer)].map((t) => t.fullName).join(", ")}</Typography>
                        <Typography
                            variant="subtitle2">{formatTimezoneDate(trainingAppointment.start, user.timezone)}
                            - {trainingAppointment.start.getTime() < (new Date()).getTime() ? 'NOW' : getTimeIn(trainingAppointment.start)}</Typography>
                        <Typography variant="subtitle2" gutterBottom>{getLessonsDuration(trainingAppointment.lessons)} minutes</Typography>
                        {trainingAppointment.lessons.map((lesson) => {
                            return (
                                <Chip key={lesson.id} size="small" label={lesson.identifier} sx={{mr: 1,}}/>
                            )
                        })}
                        <Alert severity="info" sx={{mt: 2,}}>To reschedule this session or to cancel it,
                            contact <b>{trainingAppointment.trainer.fullName}</b>. Last minute changes might not be
                            honored and may result in disciplinary
                            action.</Alert>
                    </CardContent>
                    <CardActions>
                        <SessionJoinInstructionsButton trainingAppointment={trainingAppointment}/>
                        <CompletePreparationButton trainingAppointment={trainingAppointment}
                                                   lessons={trainingAppointment.lessons}/>
                    </CardActions>
                </Card>
            </Grid>}
            {loa && <Grid size={6}>
                <Card>
                    <CardContent>
                        <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                                alignItems: "center",
                                mb: 1
                            }}>
                            <Typography variant="h6">Active LOA Request</Typography>
                            <Chip label={loa.status} color={getLoaColor(loa.status)}/>
                        </Stack>
                        <Typography
                            variant="subtitle2">{loa.start.toDateString()} - {loa.end.toDateString()}</Typography>
                    </CardContent>
                    <CardActions>
                        <Link href="/profile/loa/modify">
                            <Button variant="contained" startIcon={<Edit/>}>
                                Modify
                            </Button>
                        </Link>
                        <LoaDeleteButton loa={loa}/>
                    </CardActions>
                </Card>
            </Grid>}
            <Grid
                size={{
                    xs: 6,
                    md: 2
                }}>
                <ProfileCard user={user}/>
            </Grid>
            <Grid
                size={{
                    xs: 6,
                    md: 2
                }}>
                <Suspense fallback={<CardSkeleton title="Assigned Trainers" titleVariant="h6" lines={3}/>}>
                    <AssignedTrainersCard user={user}/>
                </Suspense>
            </Grid>
            <Grid
                size={{
                    xs: 6,
                    md: 2
                }}>
                <Suspense fallback={<CardSkeleton title="Certifications" titleVariant="h6" lines={6}/>}>
                    <CertificationsCard cid={user.cid}/>
                </Suspense>
            </Grid>
            <Grid
                size={{
                    xs: 6,
                    md: 4
                }}>
                <Suspense fallback={<CardSkeleton title="Training Progression" titleVariant="h6" lines={4}/>}>
                    <ProgressionCard user={user}/>
                </Suspense>
            </Grid>
            <Grid
                size={{
                    xs: 6,
                    md: 2
                }}>
                <LinksCard/>
            </Grid>
            <Grid
                size={{
                    xs: 6,
                    md: 4
                }}>
                <Suspense fallback={<CardSkeleton title="Feedback" titleVariant="h6" lines={5}/>}>
                    <FeedbackCard user={user}/>
                </Suspense>
            </Grid>
            <Grid
                size={{
                    xs: 6,
                    md: 2
                }}>
                <Suspense fallback={<CardSkeleton title="Events" titleVariant="h6" lines={5}/>}>
                    <EventsCard user={user}/>
                </Suspense>
            </Grid>
            <Grid
                size={8}>
                <Suspense fallback={<TrainingCardSkeleton/>}>
                    <TrainingCard user={user}/>
                </Suspense>
            </Grid>

        </Grid>
    );
}