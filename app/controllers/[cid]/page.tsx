import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {Card, CardContent, Grid, Typography} from "@mui/material";
import ProfileCard from "@/components/Profile/ProfileCard";
import {User} from "next-auth";
import StatisticsTable from "@/components/Statistics/StatisticsTable";
import {getMonthLogs} from "@/lib/hours";
import ControllingSessionsTable from "@/components/Statistics/ControllingSessionsTable";
import {getMonth, getMonthRangeUTC} from "@/lib/date";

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
    const {start, end} = getMonthRangeUTC(now.getUTCFullYear(), now.getUTCMonth());

    const [monthLog, positionsWorked] = await Promise.all([
        getMonthLogs({
            year: now.getUTCFullYear(),
            log: {
                userId: user.id,
            },
        }),
        prisma.controllerPosition.findMany({
            where: {
                log: {
                    userId: user.id,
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
        }),
    ]);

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
                        <StatisticsTable heading="Month" logs={monthLog}/>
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
                        <ControllingSessionsTable positions={positionsWorked}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>)
    );
}