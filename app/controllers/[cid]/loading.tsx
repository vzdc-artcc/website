import React from 'react';
import {Grid} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Grid container columns={2} spacing={2}>
            <Grid size={2}>
                <CardSkeleton height={240}/>
            </Grid>
            <Grid size={{xs: 2, lg: 1,}}>
                <CardSkeleton titleVariant="h6">
                    <TableSkeleton rows={6} headers={['Month', 'Delivery', 'Ground', 'Tower', 'Approach', 'Center', 'Total']}/>
                </CardSkeleton>
            </Grid>
            <Grid size={{xs: 2, lg: 1,}}>
                <CardSkeleton titleVariant="h6">
                    <TableSkeleton rows={6} headers={['Position', 'Start', 'End', 'Duration']}/>
                </CardSkeleton>
            </Grid>
        </Grid>
    );
}
