import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Grid container spacing={2} columns={2}>
            <Grid size={2}>
                <Card>
                    <CardContent>
                        <Typography variant="h5" sx={{mb: 2,}}><Skeleton width="40%"/></Typography>
                        <FormSkeleton fields={6}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={2}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 2,}}>Performance Indicator</Typography>
                        <FormSkeleton fields={1}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 1,}}>Lesson Rubric Criteria</Typography>
                        <TableSkeleton/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 2,}}>New Lesson Rubric Criteria</Typography>
                        <FormSkeleton fields={3}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 2,}}>Roster Modifications</Typography>
                        <TableSkeleton rows={3} columns={3}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 2, md: 1,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 2,}}>New Roster Modification</Typography>
                        <FormSkeleton fields={2}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
