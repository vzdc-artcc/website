import React from 'react';
import {
    Card,
    CardContent,
    Chip,
    Grid,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography
} from "@mui/material";
import {getChipColor, getMinutesAgo, getMonth, getTimeAgo, getTimeIn} from "@/lib/date";
import prisma from "@/lib/db";
import {TRAINING_ONLY_LOG_MODELS} from "@/lib/log";
import {Info, PendingOutlined} from "@mui/icons-material";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getAppointmentEnd, getLessonsDuration, getSessionHours, TRAINING_ENVIRONMENTS} from "@/lib/training";
import {getMonthRangeUTC} from "@/actions/trainingStats";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    const now = new Date();
    const {start: startOfMonth, end: startOfNextMonth} = getMonthRangeUTC(now.getUTCFullYear(), now.getUTCMonth());
    const nameSelect = {
        select: {
            firstName: true,
            lastName: true,
        },
    };

    const [mentors, instructors, sessions, recentLogs, upcomingAppointments, syncTimes, environmentAppointments] = await Promise.all([
        prisma.user.count({
            where: {
                roles: {
                    has: 'MENTOR',
                },
            },
        }),
        prisma.user.count({
            where: {
                roles: {
                    has: 'INSTRUCTOR',
                },
            },
        }),
        prisma.trainingSession.findMany({
            where: {
                start: {
                    gte: startOfMonth,
                    lt: startOfNextMonth,
                },
            },
            select: {
                start: true,
                end: true,
            },
        }),
        prisma.log.findMany({
            take: 10,
            where: {
                model: {
                    in: TRAINING_ONLY_LOG_MODELS,
                }
            },
            orderBy: {
                timestamp: 'desc'
            },
            include: {
                user: {
                    select: {
                        cid: true,
                        fullName: true,
                    },
                },
            },
        }),
        prisma.trainingAppointment.findMany({
            where: {
                start: {
                    gte: now
                }
            },
            orderBy: {
                start: 'asc'
            },
            take: 5,
            include: {
                student: nameSelect,
                trainer: nameSelect,
                lessons: {
                    select: {
                        id: true,
                        identifier: true,
                        duration: true,
                    },
                },
            },
        }),
        prisma.syncTimes.findFirst(),
        // appointments are at most a day long, so older ones cannot be using an environment anymore
        prisma.trainingAppointment.findMany({
            where: {
                environment: {
                    in: TRAINING_ENVIRONMENTS,
                },
                start: {
                    gte: new Date(now.getTime() - 24 * 60 * 60 * 1000),
                },
            },
            orderBy: {
                start: 'asc'
            },
            select: {
                start: true,
                environment: true,
                lessons: {
                    select: {
                        duration: true,
                    },
                },
            },
        }),
    ]);

    const nextAppointmentForEnvironments = TRAINING_ENVIRONMENTS.map((env) => ({
        name: env,
        start: environmentAppointments.find((appointment) => appointment.environment === env && getAppointmentEnd(appointment.start, appointment.lessons) > now)?.start,
    }));

    return (
        (<Grid container columns={4} spacing={2}>
            <Grid
                size={{
                    xs: 4,
                    md: 2,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography>Mentors</Typography>
                        <Typography variant="h4">{mentors}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    md: 2,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography>Instructors</Typography>
                        <Typography variant="h4">{instructors}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    md: 2,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography>{getMonth(now.getUTCMonth())} Sessions</Typography>
                        <Typography variant="h4">{sessions.length}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                    md: 2,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography>{getMonth(now.getUTCMonth())} Training Hours</Typography>
                        <Typography variant="h4">{getSessionHours(sessions).toFixed(3)}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4, md: 2,}}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography sx={{mb: 1,}}>Appointments Sync</Typography>
                        <Chip
                            label={syncTimes?.appointments ? `${getMinutesAgo(syncTimes.appointments)}m ago` : 'NEVER'}
                            color={getChipColor(syncTimes?.appointments)}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4, md: 2,}}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography sx={{mb: 1,}}>Environment Status</Typography>
                        {nextAppointmentForEnvironments.map((env, idx) => {
                            return (
                                <Typography key={idx} variant="subtitle2" gutterBottom>
                                    <Chip
                                        size="small"
                                        label={env.name}
                                    /> {env.start && env.start <= now ? 'IN USE' : 'Available'} {env.start && env.start > now ? getTimeIn(env.start).toLowerCase().replace('in', 'for') : ''}
                                </Typography>
                            )
                        })}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 4,
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h5" gutterBottom>Upcoming Sessions</Typography>
                        {upcomingAppointments.length === 0 &&
                            <Typography>No upcoming training appointments.</Typography>}
                        {upcomingAppointments.length > 0 &&
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Trainer</TableCell>
                                            <TableCell>Student</TableCell>
                                            <TableCell>Start</TableCell>
                                            <TableCell>Duration</TableCell>
                                            <TableCell>Environment</TableCell>
                                            <TableCell>Lesson(s)</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {upcomingAppointments.map((appointment) => (
                                            <TableRow key={appointment.id}>
                                                <TableCell>
                                                    <Chip
                                                        label={`${appointment.trainer.firstName} ${appointment.trainer.lastName}`}
                                                        size="small"
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Chip
                                                        label={`${appointment.student.firstName} ${appointment.student.lastName}`}
                                                        size="small"
                                                    />
                                                </TableCell>
                                                <TableCell>{getTimeIn(appointment.start)}</TableCell>
                                                <TableCell>{getLessonsDuration(appointment.lessons)}</TableCell>
                                                <TableCell>{appointment.doubleBooking ?
                                                    <Tooltip title="Double Booking.  Check calendar for specifics.">
                                                        <Info color="error"/>
                                                    </Tooltip>
                                                    : appointment.environment ||
                                                    <PendingOutlined color="warning"/>}</TableCell>
                                                <TableCell>
                                                    {appointment.lessons.map((lesson) => {
                                                        return (
                                                            <Chip
                                                                key={`${appointment.id}-${lesson.id}`}
                                                                label={lesson.identifier}
                                                                size="small"
                                                                color="info"
                                                                style={{margin: '2px'}}
                                                            />
                                                        )
                                                    })}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>}
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={4}>
                <Card>
                    <CardContent>
                        <Typography variant="h5">Recent Training Activity</Typography>
                        {recentLogs.length === 0 && <Typography sx={{mt: 1,}}>No recent training activity</Typography>}
                        {recentLogs.length > 0 && <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Time</TableCell>
                                        <TableCell>User</TableCell>
                                        <TableCell>Type</TableCell>
                                        <TableCell>Model</TableCell>
                                        <TableCell>Message</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {recentLogs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell>{getTimeAgo(log.timestamp)}</TableCell>
                                            <TableCell>{log.user.cid} ({log.user.fullName})</TableCell>
                                            <TableCell>{log.type}</TableCell>
                                            <TableCell>{log.model}</TableCell>
                                            <TableCell>{log.message}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>}
                    </CardContent>
                </Card>
            </Grid>
        </Grid>)
    );
}