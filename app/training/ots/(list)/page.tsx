import React from 'react';
import {
    Button,
    Card,
    CardContent,
    Chip,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography
} from "@mui/material";
import prisma from "@/lib/db";
import {getRating} from "@/lib/vatsim";
import InstructorDropdown from "@/components/OtsRecommendation/InstructorDropdown";
import OtsRecommendationDeleteButton from "@/components/OtsRecommendation/OtsRecommendationDeleteButton";
import Link from "next/link";
import {Add} from "@mui/icons-material";
import {formatZuluDate, getTimeIn} from "@/lib/date";
import {isTaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {userOptionSelect} from "@/lib/user";

export default async function Page() {
    const session = await verifyPagePermission(isTrainingStaff);

    const canModify = isTaOrWm(session.user);

    const [otsRecommendations, allInstructors] = await Promise.all([
        prisma.otsRecommendation.findMany({
            orderBy: {
                createdAt: 'asc',
            },
            select: {
                id: true,
                notes: true,
                assignedInstructorId: true,
                assignedInstructor: {
                    select: {
                        fullName: true,
                    },
                },
                student: {
                    select: {
                        cid: true,
                        fullName: true,
                        rating: true,
                        // the upcoming OTS appointments, the one with the assigned instructor is shown
                        trainingAppointmentStudent: {
                            where: {
                                start: {
                                    gte: new Date(),
                                },
                                lessons: {
                                    some: {
                                        instructorOnly: true,
                                    },
                                },
                            },
                            orderBy: {
                                start: 'asc',
                            },
                            select: {
                                id: true,
                                start: true,
                                trainerId: true,
                                lessons: {
                                    where: {
                                        instructorOnly: true,
                                    },
                                    select: {
                                        id: true,
                                        identifier: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        }),
        canModify ? prisma.user.findMany({
            where: {
                roles: {has: "INSTRUCTOR"},
            },
            select: userOptionSelect,
            orderBy: {
                lastName: 'asc',
            },
        }) : [],
    ]);

    return (
        <Card>
            <CardContent>
                <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                        justifyContent: "space-between",
                        mb: 2
                    }}>
                    <Typography variant="h5">OTS Recommendations</Typography>
                    {canModify && <Link href="/training/ots/new">
                        <Button variant="contained" size="large" startIcon={<Add/>}>New OTS Recommendation</Button>
                    </Link>}
                </Stack>
                {otsRecommendations.length === 0 && <Typography>No OTS recommendations found.</Typography>}
                {otsRecommendations.length > 0 &&
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Student</TableCell>
                                    <TableCell>Rating</TableCell>
                                    <TableCell>Instructor</TableCell>
                                    <TableCell>Appointment</TableCell>
                                    <TableCell>Notes</TableCell>
                                    <TableCell>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {otsRecommendations.map(rec => (
                                    <TableRow key={rec.id}>
                                        <TableCell>{rec.student.fullName} ({rec.student.cid})</TableCell>
                                        <TableCell>{getRating(rec.student.rating)}</TableCell>
                                        {canModify && <TableCell>
                                            <InstructorDropdown recId={rec.id} allInstructors={allInstructors}
                                                                assignedInstructorId={rec.assignedInstructorId}/>
                                        </TableCell>}
                                        {!canModify && <TableCell>
                                            {rec.assignedInstructor ? rec.assignedInstructor.fullName : 'Unassigned'}
                                        </TableCell>}
                                        <TableCell>{getAppointmentCell(rec.student.trainingAppointmentStudent, rec.assignedInstructorId)}</TableCell>
                                        <TableCell>{rec.notes}</TableCell>
                                        <TableCell>
                                            {canModify && <OtsRecommendationDeleteButton rec={rec}/>}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>}
            </CardContent>
        </Card>
    );
}

const getAppointmentCell = (appointments: {
    id: string,
    start: Date,
    trainerId: string,
    lessons: { id: string, identifier: string, }[],
}[], instructorId: string | null) => {
    if (!instructorId) {
        return '-';
    }

    const appointment = appointments.find((a) => a.trainerId === instructorId);

    if (!appointment) {
        return 'NO APPT';
    }

    return (
        <Tooltip title={`${getTimeIn(appointment.start)} - ${formatZuluDate(appointment.start)}`}>
            <span>
                {appointment.lessons.map((lesson) => (
                    <Chip
                        key={lesson.id}
                        label={lesson.identifier}
                        size="small"
                        color="info"
                    />
                ))}
            </span>
        </Tooltip>
    );
}
