import React from 'react';
import {Grid} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Grid container columns={12} spacing={2}>
            <Grid size={12}>
                <CardSkeleton titleVariant="h6"/>
            </Grid>
            {Array.from({length: 2}, (_, idx) => (
                <Grid key={idx} size={{xs: 12, md: 6,}}>
                    <CardSkeleton lines={3}/>
                </Grid>
            ))}
            {Array.from({length: 4}, (_, idx) => (
                <Grid key={idx} size={{xs: 12, md: 6, lg: 3,}}>
                    <CardSkeleton height={240}/>
                </Grid>
            ))}
            {Array.from({length: 2}, (_, idx) => (
                <Grid key={idx} size={{xs: 12, md: 6,}}>
                    <CardSkeleton height={200}/>
                </Grid>
            ))}
        </Grid>
    );
}
