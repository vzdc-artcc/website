import React from 'react';
import {Box, Card, CardContent, Chip, Grid, Typography} from "@mui/material";
import {calculatePassRate, TrainingStatistics} from "@/actions/trainingStats";
import TrainingStatisticsGraph from "@/components/TrainingStatistics/TrainingStatisticsGraph";

const smallCardSize = {
    xs: 30,
    sm: 15,
    md: 5,
};

export default function TrainingStatisticsCards({header, statistics, showMonthlySessions, noLessonsText}: {
    header: React.ReactNode,
    statistics: TrainingStatistics,
    showMonthlySessions?: boolean,
    noLessonsText: string,
}) {
    const passRate = calculatePassRate(statistics.passed, statistics.failed);

    return (
        <Grid container columns={30} spacing={2}>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        {header}
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={smallCardSize}>
                <Card>
                    <CardContent>
                        <Typography>Sessions</Typography>
                        <Typography variant="h4">{statistics.sessions}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={smallCardSize}>
                <Card>
                    <CardContent>
                        <Typography>Training Hours</Typography>
                        <Typography variant="h4">{statistics.hours.toFixed(3)}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={smallCardSize}>
                <Card>
                    <CardContent>
                        <Typography>Sessions Passed</Typography>
                        <Typography variant="h4">{statistics.passed}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={smallCardSize}>
                <Card>
                    <CardContent>
                        <Typography>Sessions Failed</Typography>
                        <Typography variant="h4">{statistics.failed}</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={smallCardSize}>
                <Card>
                    <CardContent>
                        <Typography gutterBottom>Pass Rate</Typography>
                        <Chip label={`${passRate.percentage}%`} color={passRate.color}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={smallCardSize}>
                <Card>
                    <CardContent>
                        <Typography gutterBottom>Most Run Session</Typography>
                        {statistics.mostRunLesson ?
                            <Chip
                                label={`${statistics.mostRunLesson.identifier} (${statistics.mostRunLesson.count} times)`}
                                color="info"/> :
                            <Typography variant="body2">N/A</Typography>}
                    </CardContent>
                </Card>
            </Grid>
            {statistics.topInstructors.map((trainer, idx) => (
                <Grid key={trainer.id} size={{xs: 30, md: 10,}}>
                    <Card>
                        <CardContent>
                            <Box sx={{mb: 2,}}>
                                <Typography variant="h5">{idx + 1} - {trainer.name}</Typography>
                                <Typography variant="body1">{trainer.cid}</Typography>
                            </Box>
                            <Typography variant="h6">{trainer.hours.toPrecision(3)} hours</Typography>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
            {showMonthlySessions && <Grid size={30}>
                <Card>
                    <CardContent>
                        <TrainingStatisticsGraph data={statistics.monthlySessions}
                                                 title="Number of Training Sessions per Month" xKey="month"
                                                 xTitle="Month" yKeys={['sessions']} yTitle="Number of Sessions"/>
                    </CardContent>
                </Card>
            </Grid>}
            <Grid size={30}>
                <Card>
                    <CardContent>
                        {statistics.lessonDistribution.length > 0 ?
                            <TrainingStatisticsGraph data={statistics.lessonDistribution} title="Lesson Distribution"
                                                     xKey="lesson" xTitle="Lesson" yKeys={['passed', 'failed']}
                                                     yTitle="Number of Lessons" height={600}/> :
                            <Typography variant="body2" sx={{mt: 2,}}>{noLessonsText}</Typography>}
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
