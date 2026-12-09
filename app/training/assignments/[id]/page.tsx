import React from 'react';
import {notFound} from "next/navigation";
import prisma from "@/lib/db";
import {Card, CardContent, Stack, Typography} from "@mui/material";
import TrainingAssignmentForm from "@/components/TrainingAssignment/TrainingAssignmentForm";
import TrainingAssignmentDeleteButton from "@/components/TrainingAssignment/TrainingAssignmentDeleteButton";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions, getTrainerOptionsWithStudentCounts} from "@/lib/user";

export default async function Page(props: { params: Promise<{ id: string, }> }) {
    const session = await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const {id} = params;

    const allowedEdit = isTaOrAtaOrWm(session.user);

    const [assignment, allUsers, allTrainers] = await Promise.all([
        prisma.trainingAssignment.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                primaryTrainerId: true,
                student: {
                    select: {
                        id: true,
                        cid: true,
                        fullName: true,
                    },
                },
                otherTrainers: {
                    select: {
                        id: true,
                    },
                },
            },
        }),
        getRosteredUserOptions(),
        getTrainerOptionsWithStudentCounts(),
    ]);

    if (!assignment) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={1} sx={{
                    justifyContent: "space-between"
                }}>
                    <Typography variant="h5">Training Assignment</Typography>
                    {allowedEdit && <TrainingAssignmentDeleteButton assignment={assignment} noTable/>}
                </Stack>
                <Typography variant="subtitle2"
                            sx={{mb: 2,}}>{assignment.student.fullName} ({assignment.student.cid})</Typography>
                <TrainingAssignmentForm allUsers={allUsers} allTrainers={allTrainers}
                                        studentId={assignment.student.id}
                                        trainingAssignment={assignment}
                                        otherTrainerIds={assignment.otherTrainers.map(ot => ot.id)}
                                        disabled={!allowedEdit}
                />
            </CardContent>
        </Card>
    );
}
