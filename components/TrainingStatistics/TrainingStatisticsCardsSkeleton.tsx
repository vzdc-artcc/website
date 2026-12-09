import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";

const smallCardSize = {
    xs: 30,
    sm: 15,
    md: 5,
};

const labels = ['Sessions', 'Hours', 'Passed', 'Failed', 'Pass Rate', 'Most Run Lesson'];

// the same grid as TrainingStatisticsCards
export default function TrainingStatisticsCardsSkeleton({showMonthlySessions}: { showMonthlySessions?: boolean, }) {
    return (
        <Grid container columns={30} spacing={2}>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h4"><Skeleton width="40%"/></Typography>
                    </CardContent>
                </Card>
            </Grid>
            {labels.map((label) => (
                <Grid key={label} size={smallCardSize}>
                    <Card>
                        <CardContent>
                            <Typography>{label}</Typography>
                            <Typography variant="h4"><Skeleton width="50%"/></Typography>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
            {Array.from({length: 3}, (_, idx) => (
                <Grid key={idx} size={{xs: 30, md: 10,}}>
                    <Card>
                        <CardContent>
                            <Typography variant="h5"><Skeleton width="70%"/></Typography>
                            <Typography variant="h6"><Skeleton width="40%"/></Typography>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
            {showMonthlySessions && <Grid size={30}>
                <Card>
                    <CardContent>
                        <Skeleton variant="rounded" height={300}/>
                    </CardContent>
                </Card>
            </Grid>}
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Skeleton variant="rounded" height={600}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
