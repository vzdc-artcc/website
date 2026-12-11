import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import StatCardsSkeleton from "@/components/Loading/StatCardsSkeleton";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Grid container columns={30} spacing={2}>
            <Grid size={30}>
                <Card>
                    <CardContent>
                        <Typography variant="h4"><Skeleton width="30%"/></Typography>
                    </CardContent>
                </Card>
            </Grid>
            <StatCardsSkeleton size={{xs: 30, sm: 15, md: 5,}}
                               labels={['Delivery Hours', 'Ground Hours', 'Tower Hours', 'TRACON Hours', 'Center Hours', 'Total Hours']}/>
            {Array.from({length: 3}, (_, idx) => (
                <Grid key={idx} size={{xs: 30, md: 10,}}>
                    <CardSkeleton lines={3}/>
                </Grid>
            ))}
            <Grid size={30}>
                <CardSkeleton title="Monthly Totals" titleVariant="h6" height={300}/>
            </Grid>
            <Grid size={30}>
                <CardSkeleton title="Controller Totals" titleVariant="h6" height={300}/>
            </Grid>
        </Grid>
    );
}
