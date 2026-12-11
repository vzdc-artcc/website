import React from 'react';
import {Grid} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Grid container columns={6} spacing={2}>
            <Grid size={6}>
                <CardSkeleton titleVariant="h6" lines={2}/>
            </Grid>
            <Grid size={{xs: 6, md: 3, xl: 2,}}>
                <CardSkeleton title="Events" titleVariant="h6" height={300}/>
            </Grid>
            <Grid size={{xs: 6, md: 3, xl: 2,}}>
                <CardSkeleton title="Feedback" titleVariant="h6" height={300}/>
            </Grid>
            <Grid size={{xs: 6, md: 3, xl: 2,}}>
                <CardSkeleton title="Roster" titleVariant="h6" height={300}/>
            </Grid>
            <Grid size={{xs: 6, md: 3,}}>
                <CardSkeleton title="Past ATC Positions" titleVariant="h6" height={300}/>
            </Grid>
            <Grid size={{xs: 6, md: 3,}}>
                <CardSkeleton title="Total ATC Hours" titleVariant="h6" height={300}/>
            </Grid>
        </Grid>
    );
}
