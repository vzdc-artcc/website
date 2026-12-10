import React from 'react';
import {Card, CardContent, Grid, Typography} from "@mui/material";
import StatisticsTable from "@/components/Statistics/StatisticsTable";
import {getControllerHours, getFacilityHours, getMonthLogs, toControllerLog} from "@/lib/hours";
import {isValidStatisticsYear} from "@/lib/date";
import FacilityHoursCards from "@/components/Statistics/FacilityHoursCards";
import TopControllerCards from "@/components/Statistics/TopControllerCards";

export default async function Page(props: { params: Promise<{ year: string }> }) {
    const params = await props.params;

    const {year} = params;

    if (!isValidStatisticsYear(Number(year))) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h4">Invalid Year</Typography>
                    <Typography sx={{mt: 1,}}>Year must be after 2000 and not after this year</Typography>
                </CardContent>
            </Card>
        );
    }

    const where = {year: Number(year)};

    const [totalHours, monthLog, controllers] = await Promise.all([
        getFacilityHours(where),
        getMonthLogs(where),
        getControllerHours(where),
    ]);

    return (
        <Grid container columns={30} spacing={2}>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h4">{year} Statistics</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <FacilityHoursCards hours={totalHours}/>
            <TopControllerCards controllers={controllers.slice(0, 3)} basePath={`/controllers/statistics/${year}/-`}/>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Monthly Totals</Typography>
                        <StatisticsTable heading="Month" logs={monthLog}/>
                    </CardContent>
                </Card>
            </Grid>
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
