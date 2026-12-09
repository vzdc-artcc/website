import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {Card, CardActions, CardContent, Stack, Typography} from "@mui/material";
import {formatZuluDate} from "@/lib/date";
import TrainerAssignmentRequestDeleteButton
    from "@/components/TrainerAssignmentRequest/TrainerAssignmentRequestDeleteButton";
import TrainingAssignmentForm from "@/components/TrainingAssignment/TrainingAssignmentForm";
import {getRating} from "@/lib/vatsim";
import TrainingAssignmentToggleExpressInterestButton
    from "@/components/TrainingAssignment/TrainingAssignmentToggleExpressInterestButton";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions, getTrainerOptionsWithStudentCounts} from "@/lib/user";

export default async function Page(props: { params: Promise<{ id: string, }> }) {
    const session = await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const {id} = params;

    const canAssign = isTaOrAtaOrWm(session.user);

    const [request, allUsers, allTrainers] = await Promise.all([
        prisma.trainingAssignmentRequest.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                submittedAt: true,
                student: {
                    select: {
                        id: true,
                        cid: true,
                        fullName: true,
                    },
                },
                interestedTrainers: {
                    select: {
                        id: true,
                        cid: true,
                        fullName: true,
                        rating: true,
                    },
                },
            },
        }),
        canAssign ? getRosteredUserOptions() : [],
        canAssign ? getTrainerOptionsWithStudentCounts() : [],
    ]);

    if (!request) {
        notFound();
    }

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Stack direction="row" spacing={1} sx={{
                        justifyContent: "space-between"
                    }}>
                        <Typography variant="h5">Training Request - {request.student.fullName}</Typography>
                        {canAssign && <TrainerAssignmentRequestDeleteButton request={request} noTable/>}
                    </Stack>
                    <Typography
                        variant="subtitle2">Student: {request.student.fullName} ({request.student.cid})</Typography>
                    <Typography variant="subtitle2">Submitted: {formatZuluDate(request.submittedAt)}</Typography>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Typography variant="h6">Interested Trainers</Typography>
                    {request.interestedTrainers.length === 0 &&
                        <Typography>No trainers have shown interest yet.</Typography>}
                    <Stack direction="column" spacing={1}>
                        {request.interestedTrainers.map(trainer => (
                            <Typography key={trainer.id} variant="subtitle1">{trainer.fullName} ({trainer.cid})
                                - {getRating(trainer.rating)}</Typography>
                        ))}
                    </Stack>
                </CardContent>
                <CardActions>
                    <TrainingAssignmentToggleExpressInterestButton requestId={request.id}
                                                                   hasAlreadyExpressedInterest={request.interestedTrainers.some(it => it.id === session.user.id)}/>
                </CardActions>
            </Card>
            {canAssign && <Card>
                <CardContent>
                    <Typography variant="h6" sx={{mb: 2,}}>Training Assignment</Typography>
                    <TrainingAssignmentForm allUsers={allUsers} allTrainers={allTrainers}
                                            trainingRequestId={request.id}
                                            studentId={request.student.id}/>
                </CardContent>
            </Card>}
        </Stack>

    );
}
