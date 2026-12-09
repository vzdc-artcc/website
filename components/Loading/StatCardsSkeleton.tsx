import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";

// a small card per statistic: the label and an h4 value
export default function StatCardsSkeleton({labels, count = labels?.length || 4, size = {xs: 4, md: 2, lg: 1,},}: {
    labels?: string[],
    count?: number,
    size?: { xs?: number, sm?: number, md?: number, lg?: number, },
}) {
    return Array.from({length: count}, (_, idx) => (
        <Grid key={idx} size={size}>
            <Card>
                <CardContent>
                    <Typography>{labels?.[idx] || <Skeleton width="60%"/>}</Typography>
                    <Typography variant="h4"><Skeleton width="40%"/></Typography>
                </CardContent>
            </Card>
        </Grid>
    ));
}
