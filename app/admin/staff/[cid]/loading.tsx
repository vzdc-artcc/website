import React from 'react';
import {Grid} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";

export default function Loading() {
    return (
        <Grid container columns={2} spacing={2}>
            <Grid size={2}>
                <CardSkeleton height={240}/>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <CardSkeleton title="Roles" titleVariant="h6" height={200}/>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <CardSkeleton title="Staff Positions" titleVariant="h6" height={200}/>
            </Grid>
        </Grid>
    );
}
