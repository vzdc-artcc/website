import React from 'react';
import prisma from "@/lib/db";
import {getMonth, getMonthRangeUTC, getYearRangeUTC, isValidStatisticsMonth, isValidStatisticsYear} from "@/lib/date";
import {Card, CardContent, Grid, Typography} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import StatisticsTable from "@/components/Statistics/StatisticsTable";
import {getFacilityHours, getMonthLogs} from "@/lib/hours";
import {notFound} from "next/navigation";
import ControllingSessionsTable from "@/components/Statistics/ControllingSessionsTable";
import FacilityHoursCards from "@/components/Statistics/FacilityHoursCards";

export default async function Page(props: { params: Promise<{ year: string, month: string, cid: string, }> }) {
    const params = await props.params;

    const {year, month, cid} = params;

    // '-' is the whole year
    const allMonths = month === '-';

    if (!isValidStatisticsYear(Number(year)) || (!allMonths && !isValidStatisticsMonth(Number(month)))) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h4">Invalid Timeframe</Typography>
                    <Typography sx={{mt: 1,}}>Year must be after 2000 and not after this year. Month must also be within
                        0-11 range.</Typography>
                </CardContent>
            </Card>
        );
    }

    const user = await prisma.user.findUnique({
        where: {
            cid: cid,
            controllerStatus: {
                not: 'NONE',
            },
        },
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
            preferredName: true,
            rating: true,
        },
    });

    if (!user) {
        notFound();
    }

    const where = {
        year: Number(year),
        month: allMonths ? undefined : Number(month),
        log: {
            userId: user.id,
        },
    };

    const range = allMonths ? getYearRangeUTC(Number(year)) : getMonthRangeUTC(Number(year), Number(month));

    const [totalHours, monthLog, positionsWorked] = await Promise.all([
        getFacilityHours(where),
        allMonths ? getMonthLogs(where) : [],
        prisma.controllerPosition.findMany({
            where: {
                log: {
                    userId: user.id,
                },
                start: {
                    gte: range.start,
                    lt: range.end,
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
        <Grid container columns={30} spacing={2}>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography
                            variant="h5">{user.preferredName || `${user.firstName} ${user.lastName}`}</Typography>
                        <Typography
                            variant="body2">{user.preferredName && `${user.firstName} ${user.lastName}`}</Typography>
                        <Typography>{getRating(user.rating)} • {user.cid}</Typography>
                        <Typography>{!allMonths && `${getMonth(Number(month))}, `}{year} Statistics</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <FacilityHoursCards hours={totalHours}/>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Controlling Sessions</Typography>
                        <ControllingSessionsTable positions={positionsWorked}/>
                    </CardContent>
                </Card>
            </Grid>
            {allMonths && <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Monthly Totals</Typography>
                        <StatisticsTable heading="Month" logs={monthLog}/>
                    </CardContent>
                </Card>
            </Grid>}
        </Grid>
    );
}
