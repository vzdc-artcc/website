import React, {Suspense} from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {Card, CardContent, Grid, Typography} from "@mui/material";
import ProfileCard from "@/components/Profile/ProfileCard";
import {User} from "@/types/auth";
import StatisticsTable from "@/components/Statistics/StatisticsTable";
import {getMonthLogs} from "@/lib/hours";
import ControllingSessionsTable from "@/components/Statistics/ControllingSessionsTable";
import {getMonth, getMonthRangeUTC} from "@/lib/date";
import TableSkeleton from "@/components/Loading/TableSkeleton";

async function ProfileMonthStatistics({userId, year}: { userId: string, year: number, }) {
    const monthLog = await getMonthLogs({
        year,
        log: {
            userId,
        },
    });

    return <StatisticsTable heading="Month" logs={monthLog}/>;
}

async function ProfileControllingSessions({userId, year, month}: { userId: string, year: number, month: number, }) {
    const {start, end} = getMonthRangeUTC(year, month);

    const positionsWorked = await prisma.controllerPosition.findMany({
        where: {
            log: {
                userId,
            },
            start: {
                gte: start,
                lt: end,
            },
        },
        select: {
            id: true,
            position: true,
            start: true,
            end: true,
        },
        orderBy: {
            start: 'desc',
        },
    });

    return <ControllingSessionsTable positions={positionsWorked}/>;
}

export default async function Page(props: { params: Promise<{ cid: string }> }) {

    const params = await props.params;

    const {cid} = params;

    const user = await prisma.user.findUnique({
        where: {
            cid,
            controllerStatus: {
                not: 'NONE',
            },
        },
    });

    if (!user) {
        notFound();
    }

    const now = new Date();

    return (
        (<Grid container columns={2} spacing={2}>
            <Grid size={2}>
                <ProfileCard user={user as User} viewOnly/>
            </Grid>
            <Grid
                size={{
                    xs: 2,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">{now.getUTCFullYear()} Statistics</Typography>
                        <Suspense fallback={<TableSkeleton rows={6} headers={['Month', 'Delivery', 'Ground', 'Tower', 'Approach', 'Center', 'Total']}/>}>
                            <ProfileMonthStatistics userId={user.id} year={now.getUTCFullYear()}/>
                        </Suspense>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 2,
                    lg: 1
                }}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">{getMonth(now.getUTCMonth())} Controlling Sessions</Typography>
                        <Suspense fallback={<TableSkeleton rows={6} headers={['Position', 'Start', 'End', 'Duration']}/>}>
                            <ProfileControllingSessions userId={user.id} year={now.getUTCFullYear()} month={now.getUTCMonth()}/>
                        </Suspense>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>)
    );
}