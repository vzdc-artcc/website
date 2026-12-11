import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Grid container columns={2} spacing={2}>
            <Grid size={{xs: 2, md: 1,}}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography>Upcoming Unarchived Events (30 days)</Typography>
                        <Typography variant="h4"><Skeleton width="20%"/></Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography>Next Event</Typography>
                        <Typography variant="h4"><Skeleton width="60%"/></Typography>
                        <Skeleton width="30%"/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={2}>
                <Card>
                    <CardContent>
                        <Typography variant="h5">Recent Events Activity</Typography>
                        <TableSkeleton rows={10} headers={['Time', 'User', 'Type', 'Model', 'Message']}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
