import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {User} from "@/types/auth";
import {getSession, isInstructorOrStaff, isStaff} from "@/lib/permissions";
import {Card, CardContent, Grid, Typography} from "@mui/material";
import ProfileCard from "@/components/Profile/ProfileCard";
import DossierForm from "@/components/Dossier/DossierForm";
import DossierTable from "@/components/Dossier/DossierTable";
import CertificationForm from "@/components/Certifications/CertificationForm";
import UserSettingsForm from "@/components/ControllerSettings/UserSettingsForm";
import TrainingSessionTable from '@/components/TrainingSession/TrainingSessionTable';

export default async function AdminControllerInformation({cid}: { cid: string, }) {
    const [session, controller, certificationTypes] = await Promise.all([
        getSession(),
        prisma.user.findUnique({
            where: {
                cid,
            },
            include: {
                certifications: true,
                soloCertifications: true,
                dossier: {
                    orderBy: {
                        timestamp: 'desc',
                    },
                    include: {
                        writer: {
                            select: {
                                cid: true,
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                },
            },
        }),
        prisma.certificationType.findMany({
            orderBy: {
                order: 'asc',
            },
        }),
    ]);

    if (!controller) {
        notFound();
    }

    if (!session) {
        return null;
    }

    const isInstructor = isInstructorOrStaff(session.user);
    const mentorCID = session.user.cid;
    const {
        certifications,
        soloCertifications,
        dossier,
        id,
        noEventSignup,
        noRequestLoas,
        noEditProfile,
        noRequestTrainingAssignments,
        noForceProgressionFinish,
        noRequestTrainerRelease,
        excludedFromVatusaRosterUpdate,
        hiddenFromRoster,
    } = controller;

    return (
        <Grid container columns={4} spacing={2}>
            <Grid
                size={{
                    xs: 4,
                    lg: 3
                }}>
                <ProfileCard user={controller as User} admin={isStaff(session.user)}/>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 2,}}>User Settings</Typography>
                        {!isStaff(session.user) &&
                            <Typography>You are not allowed to view user settings.</Typography>}
                        {isStaff(session.user) && <UserSettingsForm user={{
                            id,
                            noEventSignup,
                            noRequestLoas,
                            noEditProfile,
                            noRequestTrainingAssignments,
                            noForceProgressionFinish,
                            noRequestTrainerRelease,
                            excludedFromVatusaRosterUpdate,
                            hiddenFromRoster,
                        }}/>}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    lg: 4
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 1,}}>Recent Training History</Typography>
                        <TrainingSessionTable admin isInstructor={isInstructor} mentorCID={mentorCID}
                                  onlyUserId={controller.id}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    lg: 2
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 1,}}>Add Dossier Entry</Typography>
                        <DossierForm cid={controller.cid}/>
                        <Typography variant="h6" sx={{my: 2,}}>Member Dossier</Typography>
                        <DossierTable dossier={dossier}
                                      ableToViewConfidential={session.user.staffPositions.some((sp) => ['ATM', 'DATM', 'TA'].includes(sp))}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    lg: 2
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Certifications</Typography>
                        <CertificationForm cid={controller.cid} certificationTypes={certificationTypes}
                                           certifications={certifications}
                                           soloCertifications={soloCertifications}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}