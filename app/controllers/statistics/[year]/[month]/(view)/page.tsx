import React from 'react';
import {getMonth, isValidStatisticsMonth, isValidStatisticsYear} from "@/lib/date";
import {Card, CardContent, Grid, Typography} from "@mui/material";
import StatisticsTable from "@/components/Statistics/StatisticsTable";
import {getControllerHours, getFacilityHours, toControllerLog} from "@/lib/hours";
import FacilityHoursCards from "@/components/Statistics/FacilityHoursCards";
import TopControllerCards from "@/components/Statistics/TopControllerCards";

export default async function Page(props: { params: Promise<{ year: string, month: string }> }) {
    const params = await props.params;

    const {year, month} = params;

    if (!isValidStatisticsYear(Number(year)) || !isValidStatisticsMonth(Number(month))) {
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

    const where = {year: Number(year), month: Number(month)};

    const [totalHours, controllers] = await Promise.all([
        getFacilityHours(where),
        getControllerHours(where),
    ]);

    return (
        <Grid container columns={30} spacing={2}>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h4">{getMonth(Number(month))}, {year} Statistics</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <FacilityHoursCards hours={totalHours}/>
            <TopControllerCards controllers={controllers.slice(0, 3)}
                                basePath={`/controllers/statistics/${year}/${month}`}/>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Controller Totals</Typography>
                        <StatisticsTable heading="Controller" logs={toControllerLog(controllers)}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
