import React from 'react';
import {User} from "@/types/auth";
import {Box, Card, CardActions, CardContent, Chip, Stack, Typography} from "@mui/material";
import prisma from "@/lib/db";
import {getRating} from "@/lib/vatsim";
import AssignedTrainerRequestButton from "@/components/Profile/AssignedTrainerRequestButton";
import AssignedTrainerRequestCancelButton from "@/components/Profile/AssignedTrainerRequestCancelButton";
import AssignedTrainerReleaseButton from "@/components/Profile/AssignedTrainerReleaseButton";
import AssignedTrainerReleaseCancelButton from "@/components/Profile/AssignedTrainerReleaseCancelButton";

export default async function AssignedTrainersCard({user}: { user: User, }) {

    const trainerSelect = {
        select: {
            id: true,
            firstName: true,
            lastName: true,
            rating: true,
        },
    };

    const [trainingAssignment, release, trainingAssignmentRequest] = await Promise.all([
        prisma.trainingAssignment.findUnique({
            where: {
                studentId: user.id,
            },
            select: {
                primaryTrainer: trainerSelect,
                otherTrainers: trainerSelect,
            },
        }),
        prisma.trainerReleaseRequest.findUnique({
            where: {
                studentId: user.id,
            },
        }),
        prisma.trainingAssignmentRequest.findUnique({
            where: {
                studentId: user.id,
            },
        }),
    ]);

    // the queue is the requests of controllers with the same status (home or visitor), oldest first
    const queueWhere = {
        student: {
            controllerStatus: user.controllerStatus,
        },
    };

    const [requestsBefore, thirdRequest] = trainingAssignmentRequest ? await Promise.all([
        prisma.trainingAssignmentRequest.count({
            where: {
                ...queueWhere,
                submittedAt: {
                    lt: trainingAssignmentRequest.submittedAt,
                },
            },
        }),
        prisma.trainingAssignmentRequest.findFirst({
            where: queueWhere,
            orderBy: {
                submittedAt: 'asc',
            },
            select: {
                submittedAt: true,
            },
            skip: 2,
        }),
    ]) : [0, null];

    const positionInQueue = requestsBefore + 1;

    let estimatedWaitTime = positionInQueue > 3 && trainingAssignmentRequest && thirdRequest ? `${Math.max(1, Math.ceil(differenceDays(trainingAssignmentRequest.submittedAt, thirdRequest.submittedAt) / 30))} months` : `Less than 1 month`;

    if (user.controllerStatus === 'VISITOR') {
        estimatedWaitTime = 'N/A for Visiting Controllers';
    }

    return (
        <Card sx={{height: '100%',}}>
            <CardContent>
                <Typography variant="h6" gutterBottom>Assigned Trainers</Typography>
                {!trainingAssignment && trainingAssignmentRequest &&
                    <>
                        <Chip color="warning" label="REQUEST PENDING"/>
                        <Typography sx={{mt: 1,}} gutterBottom>Position: <b>{positionInQueue}</b></Typography>
                        <Typography gutterBottom>Estimated Wait Time: <b>{estimatedWaitTime}</b></Typography>
                        {user.controllerStatus === 'HOME' &&
                            <Typography sx={{display: 'block'}} variant="caption" gutterBottom><b>Training wait time
                                estimates
                                may not be fully accurate.</b> Estimates are calculated based on your position in
                                the {user.controllerStatus} training queue and those at the front of the
                                queue.</Typography>}
                        {user.controllerStatus === 'VISITOR' &&
                            <Typography sx={{display: 'block'}} variant="caption" gutterBottom><b>Visiting controllers
                                should
                                expect much longer wait times for training.</b> Home controllers are prioritized in the
                                training assignment queue over visitors. Message the Training Administrator if you have
                                any questions about visitor training assignments.</Typography>}
                        <Typography sx={{mb: 2, display: 'block'}} variant="caption">You are strongly encouraged to look
                            for impromptu training sessions that can be posted by a member of the training team.
                            More information is available in the Training Order.</Typography>
                        <AssignedTrainerRequestCancelButton request={trainingAssignmentRequest}/>
                    </>
                }
                {!trainingAssignment && !trainingAssignmentRequest &&
                    <Typography variant="body1">You do not have any assigned trainers.</Typography>}
                {trainingAssignment && (
                    <Stack direction="column" spacing={1}>
                        <Box>
                            <Typography variant="subtitle2">Primary Trainer</Typography>
                            <Typography
                                variant="body2">{trainingAssignment.primaryTrainer.firstName} {trainingAssignment.primaryTrainer.lastName} - {getRating(trainingAssignment.primaryTrainer.rating)}</Typography>
                        </Box>
                        <Box>
                            <Typography variant="subtitle2">Other Trainers</Typography>
                            {trainingAssignment.otherTrainers.map(trainer => (
                                <Typography key={trainer.id}
                                            variant="body2">{trainer.firstName} {trainer.lastName} - {getRating(trainer.rating)}</Typography>
                            ))}
                        </Box>
                    </Stack>
                )}
            </CardContent>
            <CardActions>
                {!trainingAssignment && !trainingAssignmentRequest && !user.noRequestTrainingAssignments &&
                    <AssignedTrainerRequestButton/>
                }
                {trainingAssignment && !release && !user.noRequestTrainerRelease &&
                    <AssignedTrainerReleaseButton/>
                }
                {trainingAssignment && release && <AssignedTrainerReleaseCancelButton release={release}/>}
            </CardActions>

        </Card>
    );
}

const differenceDays = (date1: Date, date2: Date) => {
    const diffTime = Math.abs(date2.getTime() - date1.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}