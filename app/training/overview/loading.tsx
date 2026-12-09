import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import StatCardsSkeleton from "@/components/Loading/StatCardsSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Grid container columns={4} spacing={2}>
            <StatCardsSkeleton labels={['Mentors', 'Instructors']} count={4}/>
            <Grid size={{xs: 4, md: 2,}}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography sx={{mb: 1,}}>Appointments Sync</Typography>
                        <Skeleton variant="rounded" width={100} height={32}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4, md: 2,}}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography sx={{mb: 1,}}>Environment Status</Typography>
                        <Skeleton width="50%"/>
                        <Skeleton width="50%"/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h5" gutterBottom>Upcoming Sessions</Typography>
                        <TableSkeleton headers={['Trainer', 'Student', 'Start', 'Duration', 'Environment', 'Lesson(s)']}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h5" gutterBottom>Recent Training Activity</Typography>
                        <TableSkeleton rows={10} headers={['Time', 'User', 'Type', 'Model', 'Message']}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
