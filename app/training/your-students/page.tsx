import React from 'react';
import {
    Card,
    CardContent,
    Chip,
    IconButton,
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
import Link from "next/link";
import {Check, Close, Event, Info, LocalActivity, MilitaryTech, PendingOutlined, People} from "@mui/icons-material";
import {formatTimezoneDate, formatZuluDate, getTimeAgo, getTimeIn} from "@/lib/date";
import TrainingAppointmentFormDialog from "@/components/TrainingAppointment/TrainingAppointmentFormDialog";
import TrainingAppointmentDeleteButton from "@/components/TrainingAppointment/TrainingAppointmentDeleteButton";
import {format} from "date-fns";
import TrainerSideRequestButton from "@/components/TrainerReleaseRequest/TrainerSideRequestButton";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions, getTrainerOptions} from "@/lib/user";
import {getLastSessionColor, getLessonsDuration} from "@/lib/training";

const createCalendarLink = (
    startDate: Date,
    durationMinutes: number,
    timezone: string,
    studentName: string,
    sessionDetails: string
): string => {
    // the wall clock time in the user's timezone, google calendar is told the timezone with ctz
    const startDateLocal = new Date(startDate.toLocaleString("en-US", {timeZone: timezone}));
    const endDateLocal = new Date(startDateLocal.getTime() + durationMinutes * 60 * 1000);

    // Format dates in Google Calendar format
    const formatDate = (date: Date) => format(date, "yyyyMMdd'T'HHmmss");

    const start = formatDate(startDateLocal);
    const end = formatDate(endDateLocal);

    // Generate the calendar link
    return `https://www.google.com/calendar/render?action=TEMPLATE&text=Session%20with%20${encodeURIComponent(
        studentName
    )}&details=${encodeURIComponent(sessionDetails)}&dates=${start}/${end}&ctz=${timezone}`;
};

const getStudents = async (trainerId: string) => {
    const now = new Date();

    return prisma.user.findMany({
        where: {
            trainingAssignmentStudent: {
                OR: [
                    {primaryTrainerId: trainerId},
                    {otherTrainers: {some: {id: trainerId}}},
                ],
            },
        },
        select: {
            id: true,
            cid: true,
            fullName: true,
            rating: true,
            trainingAssignmentStudent: {
                select: {
                    id: true,
                    primaryTrainerId: true,
                },
            },
            trainingAppointmentStudent: {
                where: {
                    start: {
                        gte: now,
                    },
                },
                orderBy: {
                    start: 'asc',
                },
                select: {
                    start: true,
                    trainer: {
                        select: {
                            fullName: true,
                        },
                    },
                    lessons: {
                        select: {
                            identifier: true,
                        },
                    },
                },
                take: 1,
            },
            trainingSessions: {
                orderBy: {
                    start: 'desc',
                },
                select: {
                    id: true,
                    start: true,
                    tickets: {
                        select: {
                            passed: true,
                            lesson: {
                                select: {
                                    id: true,
                                    identifier: true,
                                },
                            },
                        },
                    },
                },
                take: 1,
            },
        },
        orderBy: {
            lastName: 'asc',
        },
    });
}

type Student = Awaited<ReturnType<typeof getStudents>>[number];

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    const isInstructor = session.user.roles.includes('INSTRUCTOR');

    const nowMinus30Minutes = new Date(Date.now() - 30 * 60 * 1000);

    const trainerSelect = {
        select: {
            operatingInitials: true,
            fullName: true,
        },
    };

    const [allStudents, allTrainers, allLessons, students, trainingAppointments, otsAssignments] = await Promise.all([
        getRosteredUserOptions(),
        getTrainerOptions(),
        prisma.lesson.findMany({
            select: {
                id: true,
                identifier: true,
                name: true,
                duration: true,
            },
            orderBy: {
                identifier: 'asc',
            },
        }),
        getStudents(session.user.id),
        prisma.trainingAppointment.findMany({
            where: {
                OR: [
                    {
                        trainerId: session.user.id,
                    },
                    {
                        additionalTrainers: {
                            some: {
                                trainerId: session.user.id,
                            },
                        },
                    }
                ],
                start: {
                    gte: nowMinus30Minutes,
                },
            },
            include: {
                trainer: trainerSelect,
                additionalTrainers: {
                    include: {
                        trainer: trainerSelect,
                    }
                },
                student: {
                    select: {
                        fullName: true,
                        rating: true,
                    },
                },
                lessons: {
                    select: {
                        id: true,
                        identifier: true,
                        duration: true,
                    },
                },
            },
            orderBy: {
                start: 'asc',
            }
        }),
        isInstructor ? prisma.otsRecommendation.findMany({
            where: {
                assignedInstructorId: session.user.id,
            },
            include: {
                student: {
                    select: {
                        fullName: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'asc',
            },
        }) : [],
    ]);

    const primaryStudents = students.filter((s) => s.trainingAssignmentStudent?.primaryTrainerId === session.user.id);
    const otherStudents = students.filter((s) => s.trainingAssignmentStudent?.primaryTrainerId !== session.user.id);
    const assignedStudentIds = [...students.map((s) => s.id), ...otsAssignments.map((ots) => ots.studentId)];

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Stack
                        direction="row"
                        spacing={2}
                        sx={{
                            justifyContent: "space-between",
                            alignItems: "center",
                            mb: 1
                        }}>
                        <Typography variant="h5">Your Upcoming Sessions</Typography>
                        <TrainingAppointmentFormDialog timeZone={session.user.timezone}
                                                       allTrainers={allTrainers}
                                                       assignedStudentIds={assignedStudentIds}
                                                       allStudents={allStudents}
                                                       allLessons={allLessons}/>
                    </Stack>
                    {trainingAppointments.length === 0 &&
                        <Typography>You have no upcoming training appointments.</Typography>}
                    {trainingAppointments.length > 0 && <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Time</TableCell>
                                    <TableCell>Mins</TableCell>
                                    <TableCell>Student</TableCell>
                                    <TableCell>Trainer(s)</TableCell>
                                    <TableCell>Prep</TableCell>
                                    <TableCell>Box</TableCell>
                                    <TableCell>Lesson(s)</TableCell>
                                    <TableCell>Notes</TableCell>
                                    <TableCell>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {trainingAppointments.map((ta) => {
                                    const duration = getLessonsDuration(ta.lessons);
                                    const trainers = [{
                                        trainer: ta.trainer,
                                        description: null,
                                    }, ...ta.additionalTrainers];

                                    return (
                                        <TableRow key={ta.id}>
                                            <TableCell>{formatTimezoneDate(ta.start, session.user.timezone)}</TableCell>
                                            <TableCell>{duration}</TableCell>
                                            <TableCell>{`${ta.student.fullName} - ${getRating(ta.student.rating)}`}</TableCell>
                                            <TableCell>
                                                <Tooltip
                                                    title={trainers.map((at) => `${at.trainer.fullName} ${at.description ? `(${at.description})` : ''}`).join(', ')}>
                                                    <span>{trainers.map((at) => `${at.trainer.operatingInitials} ${at.description ? `(${at.description})` : ''}`).join(', ')}</span>
                                                </Tooltip>
                                            </TableCell>
                                            <TableCell>{ta.preparationCompleted ? <Check color="success"/> :
                                                <Close color="error"/>}</TableCell>
                                            <TableCell>{ta.doubleBooking ?
                                                <Tooltip
                                                    title="Double Booking.  Check calendar for specifics and consider rescheduling.">
                                                    <Info color="error"/>
                                                </Tooltip>
                                                : ta.environment ||
                                                <PendingOutlined color="warning"/>}
                                            </TableCell>
                                            <TableCell>{ta.lessons.map((l) => (
                                                <Chip size="small"
                                                      key={l.id}
                                                      label={l.identifier}
                                                      color="info"
                                                      sx={{margin: '2px'}}
                                                />
                                            ))}</TableCell>
                                            <TableCell>
                                                <Tooltip title={ta.notes || ''} arrow>
                                                    <Typography variant="caption">
                                                        {ta.notes.length > 20 ? `${ta.notes.substring(0, 20)}...` : ta.notes || ''}
                                                    </Typography>
                                                </Tooltip>
                                            </TableCell>
                                            <TableCell>
                                                <Link
                                                    href={createCalendarLink(
                                                        ta.start,
                                                        duration,
                                                        session.user.timezone,
                                                        ta.student.fullName || '',
                                                        `Session with ${ta.student.fullName} covering lessons: ${ta.lessons.map((l) => l.identifier).join(', ')}`
                                                    )}
                                                >
                                                    <Tooltip title="Add to Google Calendar">
                                                        <IconButton>
                                                            <Event/>
                                                        </IconButton>
                                                    </Tooltip>
                                                </Link>
                                                {ta.trainerId === session.user.id &&
                                                    <TrainingAppointmentFormDialog timeZone={session.user.timezone}
                                                                                   allTrainers={allTrainers}
                                                                                   trainingAppointment={{
                                                                                       id: ta.id,
                                                                                       studentId: ta.studentId,
                                                                                       start: ta.start,
                                                                                       lessonIds: ta.lessons.map(l => l.id),
                                                                                       additionalTrainers: ta.additionalTrainers,
                                                                                       notes: ta.notes || '',
                                                                                   }}
                                                                                   assignedStudentIds={assignedStudentIds}
                                                                                   allStudents={allStudents}
                                                                                   allLessons={allLessons}/>}
                                                {ta.trainerId === session.user.id &&
                                                    <TrainingAppointmentDeleteButton
                                                        trainingAppointment={{id: ta.id, start: ta.start,}}/>}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </TableContainer>}
                </CardContent>
            </Card>
            {isInstructor && <Card sx={{border: otsAssignments.length > 0 ? 2 : 0, borderColor: 'red',}}>
                <CardContent>
                    <Typography variant="h5" gutterBottom>OTS Assignments</Typography>
                    {otsAssignments.length === 0 && <Typography>You have no OTS assignments.</Typography>}
                    {otsAssignments.length > 0 &&
                        <Typography sx={{mb: 2,}}>You have been assigned the following VATUSA OTS evaluations. Please
                            reach out to the
                            student(s) to schedule the session and make an appointment. The assignment will
                            automatically get deleted when an OTS lesson ticket is submitted.</Typography>}
                    {otsAssignments.length > 0 && <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Student</TableCell>
                                    <TableCell>Submitted</TableCell>
                                    <TableCell>Notes</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {otsAssignments.map((ots) => (
                                    <TableRow key={ots.id}>
                                        <TableCell>{ots.student.fullName}</TableCell>
                                        <TableCell>{formatZuluDate(ots.createdAt)}</TableCell>
                                        <TableCell>{ots.notes}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>}
                </CardContent>
            </Card>}
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{mb: 1,}}>Primary Students</Typography>
                    {primaryStudents.length === 0 && <Typography>You have no primary students.</Typography>}
                    {primaryStudents.length > 0 && getTable(primaryStudents, session.user.timezone)}
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{mb: 1,}}>Other Students</Typography>
                    {otherStudents.length === 0 && <Typography>You have no other students.</Typography>}
                    {otherStudents.length > 0 && getTable(otherStudents, session.user.timezone)}
                </CardContent>
            </Card>
        </Stack>
    );
}

const getTable = (students: Student[], timezone: string) => (
    <TableContainer>
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Rating</TableCell>
                    <TableCell>Last Session Date</TableCell>
                    <TableCell>Last Session Lesson(s)</TableCell>
                    <TableCell>Future Session</TableCell>
                    <TableCell>Actions</TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {students.map((student) => {
                    const lastSession = student.trainingSessions[0];
                    const nextAppointment = student.trainingAppointmentStudent[0];

                    return (
                        <TableRow key={student.id}>
                            <TableCell>{student.fullName}</TableCell>
                            <TableCell>{getRating(student.rating)}</TableCell>
                            <TableCell>
                                {lastSession ? (
                                    <Tooltip title={formatZuluDate(lastSession.start)}>
                                        <Chip
                                            label={getTimeAgo(lastSession.start)}
                                            size="small"
                                            color={getLastSessionColor(lastSession.start)}
                                        />
                                    </Tooltip>
                                ) : 'N/A'}
                            </TableCell>
                            <TableCell>{lastSession ? lastSession.tickets.map((ticket) =>
                                <Chip size="small"
                                      key={ticket.lesson.id}
                                      label={ticket.lesson.identifier}
                                      color={ticket.passed ? 'success' : 'error'}
                                      sx={{mr: 1,}}
                                />) : 'N/A'}
                            </TableCell>
                            <TableCell>
                                {nextAppointment ? (
                                    <Tooltip
                                        title={`${formatTimezoneDate(nextAppointment.start, timezone)} with ${nextAppointment.trainer.fullName}: ${nextAppointment.lessons.map((l) => l.identifier).join(', ')}`}>
                                        <Link
                                            href={`/training/appointments?sortField=start&sortDirection=asc&filterField=student&filterValue=${student.cid}&filterOperator=equals`}>
                                            <Chip
                                                label={getTimeIn(nextAppointment.start)}
                                                size="small"
                                                color="info"
                                            />
                                        </Link>
                                    </Tooltip>
                                ) : ''}
                            </TableCell>
                            <TableCell>
                                {lastSession ? (
                                    <Tooltip title="View Last Training Session">
                                        <Link href={`/training/sessions/${lastSession.id}`} target="_blank">
                                            <IconButton>
                                                <LocalActivity/>
                                            </IconButton>
                                        </Link>
                                    </Tooltip>
                                ) : null}
                                <Tooltip title="View Certifications">
                                    <Link href={`/training/controller/${student.cid}`} target="_blank">
                                        <IconButton>
                                            <MilitaryTech/>
                                        </IconButton>
                                    </Link>
                                </Tooltip>
                                <Tooltip title="View Training Assignment">
                                    <Link href={`/training/assignments/${student.trainingAssignmentStudent?.id}`}
                                          target="_blank">
                                        <IconButton>
                                            <People/>
                                        </IconButton>
                                    </Link>
                                </Tooltip>
                                <TrainerSideRequestButton studentId={student.id}/>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    </TableContainer>
);
