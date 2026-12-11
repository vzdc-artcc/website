import React from 'react';
import {Grid, Skeleton, Typography} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import {TrainingCardSkeleton} from "@/components/Profile/TrainingCard";

export default function Loading() {
    return (
        <Grid container columns={6} spacing={2}>
            <Grid size={6}>
                <Typography variant="h4">Your Profile</Typography>
            </Grid>
            <Grid size={{xs: 6, md: 2,}}>
                <Skeleton variant="rounded" height={250}/>
            </Grid>
            <Grid size={{xs: 6, md: 2,}}>
                <CardSkeleton title="Assigned Trainers" titleVariant="h6" lines={3}/>
            </Grid>
            <Grid size={{xs: 6, md: 2,}}>
                <CardSkeleton title="Certifications" titleVariant="h6" lines={6}/>
            </Grid>
            <Grid size={{xs: 6, md: 4,}}>
                <CardSkeleton title="Training Progression" titleVariant="h6" lines={4}/>
            </Grid>
            <Grid size={{xs: 6, md: 2,}}>
                <CardSkeleton title="Quick Links" titleVariant="h6" lines={4}/>
            </Grid>
            <Grid size={{xs: 6, md: 4,}}>
                <CardSkeleton title="Feedback" titleVariant="h6" lines={5}/>
            </Grid>
            <Grid size={{xs: 6, md: 2,}}>
                <CardSkeleton title="Events" titleVariant="h6" lines={5}/>
            </Grid>
            <Grid size={8}>
                <TrainingCardSkeleton/>
            </Grid>
        </Grid>
    );
}
