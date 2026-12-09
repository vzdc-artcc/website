import React from 'react';
import {Card, CardContent, Grid, Skeleton, Typography} from "@mui/material";
import FormSkeleton from "@/components/Loading/FormSkeleton";
import DataGridSkeleton from "@/components/Loading/DataGridSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

// the same grid as AdminControllerInformation
export default function AdminControllerInformationSkeleton() {
    return (
        <Grid container columns={4} spacing={2}>
            <Grid size={{xs: 4, lg: 3,}}>
                <Skeleton variant="rounded" height={250}/>
            </Grid>
            <Grid size={{xs: 4, lg: 1,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 2,}}>User Settings</Typography>
                        <FormSkeleton fields={2}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4, lg: 4,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 1,}}>Recent Training History</Typography>
                        <DataGridSkeleton rows={5}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4, lg: 2,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6" sx={{mb: 1,}}>Add Dossier Entry</Typography>
                        <FormSkeleton fields={1}/>
                        <Typography variant="h6" sx={{my: 2,}}>Member Dossier</Typography>
                        <TableSkeleton columns={3}/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid size={{xs: 4, lg: 2,}}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">Certifications</Typography>
                        <FormSkeleton fields={5}/>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
