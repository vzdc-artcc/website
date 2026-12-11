import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";
import {getMonth} from "@/lib/date";

const counts = ['Membership', 'Visitors', 'Training Staff', `${getMonth(new Date().getMonth())} Hours`];
const syncs = ['Roster Sync', 'Statistics Sync', 'Solo Endorsement Sync', 'Events Sync', 'LOA Sync'];

export default function Loading() {
    return (
        <Grid container columns={20} spacing={2}>
            {counts.map((label) => (
                <Grid key={label} size={{xs: 20, md: 10, lg: 5,}}>
                    <Card>
                        <CardContent>
                            <Typography>{label}</Typography>
                            <Typography variant="h4"><Skeleton width="40%"/></Typography>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
            {syncs.map((label) => (
                <Grid key={label} size={{xs: 20, md: 10, lg: 4,}}>
                    <Card sx={{height: '100%',}}>
                        <CardContent>
                            <Typography sx={{mb: 1,}}>{label}</Typography>
                            <Skeleton variant="rounded" width={100} height={32}/>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
            <Grid size={20}>
                <Card>
                    <CardContent>
                        <Typography variant="h5">Recent Activity</Typography>
                        <TableSkeleton rows={10} headers={['Time', 'User', 'Type', 'Model', 'Message']}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
