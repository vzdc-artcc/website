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
import {User} from "next-auth";
import {getRating} from "@/lib/vatsim";
import Link from "next/link";
import {Check, Close, Event, Info, LocalActivity, MilitaryTech, PendingOutlined, People} from "@mui/icons-material";
import {Lesson} from "@/generated/prisma/client";
import {formatTimezoneDate, formatZuluDate, getTimeAgo, getTimeIn} from "@/lib/date";
import TrainingAppointmentFormDialog from "@/components/TrainingAppointment/TrainingAppointmentFormDialog";
import TrainingAppointmentDeleteButton from "@/components/TrainingAppointment/TrainingAppointmentDeleteButton";
import {format} from "date-fns";
import TrainerSideRequestButton from "@/components/TrainerReleaseRequest/TrainerSideRequestButton";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

const createCalendarLink = (
    startDate: Date,
    durationMinutes: number,
    timezone: string,
    studentName: string,
    sessionDetails: string
): string => {
    // Convert startDate to GMT
    const startDateGMT = new Date(startDate.toLocaleString("en-US", {timeZone: timezone}));
    const endDateGMT = new Date(startDateGMT.getTime() + durationMinutes * 60 * 1000);

    // Format dates in Google Calendar format
    const formatDate = (date: Date) => format(date, "yyyyMMdd'T'HHmmss");

    const start = formatDate(startDateGMT);
    const end = formatDate(endDateGMT);

    // Generate the calendar link
    return `https://www.google.com/calendar/render?action=TEMPLATE&text=Session%20with%20${encodeURIComponent(
        studentName
    )}&details=${encodeURIComponent(sessionDetails)}&dates=${start}/${end}&ctz=${timezone}`;
};

export type Student = {
    user: User,
    trainingAssignmentId?: string,
    lastSession: {
        start: Date,
        id: string,
        tickets: {
            lesson: Lesson,
            passed: boolean,
        }[],
    } | undefined,
    trainingAppointmentStudent: {
        start: Date,
        trainer: {
            fullName: string | null,
        },
        lessons: {
            id: string,
            identifier: string,
        }[],
    }[],
}

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    if (!session) {
        throw new Error('User not authenticated');
    }

    const isInstructor = session.user.roles.includes('INSTRUCTOR');

    const allUsers = await prisma.user.findMany({
        where: {
            controllerStatus: {
                not: 'NONE',
            },
        },
        select: {
            id: true,
            firstName: true,
            lastName: true,
            fullName: true,
            cid: true,
            roles: true,
            operatingInitials: true,
        }
    });

    const allTrainers = allUsers.filter((u) => u.roles.some((r) => ["MENTOR", "INSTRUCTOR"].includes(r)))

    const allLessons = await prisma.lesson.findMany({
        select: {
            id: true,
            identifier: true,
            name: true,
            duration: true,
        },
        orderBy: {
            identifier: 'asc',
        },
    });

    const primaryStudentsData = await prisma.user.findMany({
        where: {
            trainingAssignmentStudent: {
                primaryTrainerId: session.user.id,
            },
        },
        include: {
            trainingAssignmentStudent: true,
            trainingAppointmentStudent: {
                orderBy: {
                    start: 'asc',
                },
                where: {
                    start: {
                        gte: new Date(),
                    }
                },
                include: {
                    additionalTrainers: true,
                    trainer: {
                        select: {
                            fullName: true,
                        },
                    },
                    lessons: {
                        select: {
                            id: true,
                            identifier: true,
                        }
                    },
                },
                take: 1,
            },
            trainingSessions: {
                orderBy: {start: 'desc'},
                take: 1,
                include: {
                    tickets: {
                        include: {
                            lesson: true,
                        },
                    },
                },
            },
        },
    });

    const otherStudentsData = await prisma.user.findMany({
        where: {
            trainingAssignmentStudent: {
                otherTrainers: {
                    some: {
                        id: session.user.id,
                    },
                },
            },
        },
        include: {
            trainingAssignmentStudent: true,
            trainingAppointmentStudent: {
                orderBy: {
                    start: 'asc',
                },
                where: {
                    start: {
                        gte: new Date(),
                    }
                },
                include: {
                    additionalTrainers: true,
                    trainer: {
                        select: {
                            fullName: true,
                        },
                    },
                    lessons: {
                        select: {
                            id: true,
                            identifier: true,
                        }
                    },
                },
            },
            trainingSessions: {
                orderBy: {start: 'desc'},
                take: 1,
                include: {
                    tickets: {
                        include: {
                            lesson: true,
                        },
                    },
                },
            },
        },
    });

    const primaryStudents: Student[] = primaryStudentsData.map(student => ({
        user: student as User,
        trainingAssignmentId: student.trainingAssignmentStudent?.id,
        lastSession: student.trainingSessions[0] ? {
            start: student.trainingSessions[0].start,
            id: student.trainingSessions[0].id,
            tickets: student.trainingSessions[0].tickets.map(ticket => ({
                lesson: ticket.lesson,
                passed: ticket.passed,
            })),
        } : undefined,
        trainingAppointmentStudent: student.trainingAppointmentStudent,
    }));

    const otherStudents: Student[] = otherStudentsData.map(student => ({
        user: student as User,
        trainingAssignmentId: student.trainingAssignmentStudent?.id,
        lastSession: student.trainingSessions[0] ? {
            start: student.trainingSessions[0].start,
            id: student.trainingSessions[0].id,
            tickets: student.trainingSessions[0].tickets.map(ticket => ({
                lesson: ticket.lesson,
                passed: ticket.passed,
            })),
        } : undefined,
        trainingAppointmentStudent: student.trainingAppointmentStudent,
    }));

    const nowMinus30Minutes = new Date(Date.now() - 30 * 60 * 1000);

    const trainingAppointments = await prisma.trainingAppointment.findMany({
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
            additionalTrainers: {
                include: {
                    trainer: {
                        select: {
                            operatingInitials: true,
                            fullName: true,
                        }
                    },
                }
            },
            student: true,
            lessons: true,
        },
        orderBy: {
            start: 'asc',
        }
    });

    const otsAssignments = await prisma.otsRecommendation.findMany({
        where: {
            assignedInstructorId: session.user.id,
        },
        include: {
            student: true,
        },
        orderBy: {
            createdAt: 'asc',
        },
    });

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
                                                       allTrainers={allTrainers as User[]}
                                                       assignedStudents={[...primaryStudents, ...otherStudents, ...otsAssignments.map((oa) => ({
                                                           user: oa.student as User,
                                                           trainingAppointmentStudent: [],
                                                           lastSession: undefined,
                                                           trainingAssignmentId: undefined,
                                                       }))]}
                                                       allStudents={allUsers as User[]}
                                                       allLessons={allLessons as Lesson[]}/>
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
                                {trainingAppointments.map((ta) => (
                                    <TableRow key={ta.id}>
                                        <TableCell>{formatTimezoneDate(ta.start, session.user.timezone)}</TableCell>
                                        <TableCell>{ta.lessons.map((l) => l.duration).reduce((p, c) => {
                                            return p + c;
                                        }, 0)}</TableCell>
                                        <TableCell>{`${ta.student.fullName} - ${getRating(ta.student.rating)}`}</TableCell>
                                        <TableCell>
                                            <Tooltip
                                                title={[{
                                                    trainer: session.user,
                                                    description: null,
                                                }, ...ta.additionalTrainers,].map((at) => `${at.trainer.fullName} ${at.description ? `(${at.description})` : ''}`).join(', ')}>
                                                <span>{[{
                                                    trainer: session.user,
                                                    description: null,
                                                }, ...ta.additionalTrainers,].map((at) => `${at.trainer.operatingInitials} ${at.description ? `(${at.description})` : ''}`).join(', ')}</span>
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
                                                    ta.lessons.map((l) => l.duration).reduce((p, c) => p + c, 0),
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
                                                                           allTrainers={allTrainers as User[]}
                                                                           trainingAppointment={{
                                                id: ta.id,
                                                studentId: ta.studentId,
                                                start: ta.start,
                                                lessonIds: ta.lessons.map(l => l.id),
                                                                               additionalTrainers: ta.additionalTrainers,
                                                                               notes: ta.notes || '',
                                            }} assignedStudents={[...primaryStudents, ...otherStudents]}
                                                                           allStudents={allUsers as User[]}
                                                                               allLessons={allLessons as Lesson[]}/>}
                                            {ta.trainerId === session.user.id &&
                                                <TrainingAppointmentDeleteButton trainingAppointment={ta}/>}
                                        </TableCell>
                                    </TableRow>
                                ))}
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
                {students.map(student => (<TableRow key={student.user.id}>
                    <TableCell>{student.user.fullName}</TableCell>
                    <TableCell>{getRating(student.user.rating)}</TableCell>
                    <TableCell>
                        {student.lastSession ? (
                            <Tooltip title={formatZuluDate(student.lastSession.start)}>
                                <Chip
                                    label={getTimeAgo(student.lastSession.start)}
                                    size="small"
                                    color={(() => {
                                        const lastSessionDate = new Date(student.lastSession.start);
                                        const now = new Date();
                                        const oneWeekInMs = 7 * 24 * 60 * 60 * 1000;
                                        const twoWeeksInMs = 2 * oneWeekInMs;

                                        if ((now.getTime() - lastSessionDate.getTime()) > twoWeeksInMs) {
                                            return 'error';
                                        } else if ((now.getTime() - lastSessionDate.getTime()) > oneWeekInMs) {
                                            return 'warning';
                                        } else {
                                            return 'success';
                                        }
                                    })()}
                                />
                            </Tooltip>
                        ) : 'N/A'}
                    </TableCell>
                    <TableCell>{student.lastSession ? student.lastSession.tickets.map((ticket) =>
                        <Chip size="small"
                              key={ticket.lesson.id}
                              label={ticket.lesson.identifier}
                              color={ticket.passed ? 'success' : 'error'}
                              sx={{mr: 1,}}
                        />) : 'N/A'}
                    </TableCell>
                    <TableCell>
                        {student.trainingAppointmentStudent.length > 0 ? (
                            <Tooltip
                                title={`${formatTimezoneDate(student.trainingAppointmentStudent[0].start, timezone)} with ${student.trainingAppointmentStudent[0].trainer.fullName}: ${student.trainingAppointmentStudent[0].lessons.map((l) => l.identifier).join(', ')}`}>
                                <Link
                                    href={`/training/appointments?sortField=start&sortDirection=asc&filterField=student&filterValue=${student.user.cid}&filterOperator=equals`}>
                                    <Chip
                                        label={getTimeIn(student.trainingAppointmentStudent[0].start)}
                                        size="small"
                                        color="info"
                                    />
                                </Link>
                            </Tooltip>
                        ) : ''}
                    </TableCell>
                    <TableCell>
                        {student.lastSession ? (
                            <Tooltip title="View Last Training Session">
                                <Link href={`/training/sessions/${student.lastSession.id}`} target="_blank">
                                    <IconButton>
                                        <LocalActivity/>
                                    </IconButton>
                                </Link>
                            </Tooltip>
                        ) : null}
                        <Tooltip title="View Certifications">
                            <Link href={`/training/controller/${student.user.cid}`} target="_blank">
                                <IconButton>
                                    <MilitaryTech/>
                                </IconButton>
                            </Link>
                        </Tooltip>
                        <Tooltip title="View Training Assignment">
                            <Link href={`/training/assignments/${student.trainingAssignmentId}`} target="_blank">
                                <IconButton>
                                    <People/>
                                </IconButton>
                            </Link>
                        </Tooltip>
                        <TrainerSideRequestButton student={student.user}/>
                    </TableCell>
                </TableRow>))}
            </TableBody>
        </Table>
    </TableContainer>
);