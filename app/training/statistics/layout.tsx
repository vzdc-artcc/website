import React, {Suspense} from 'react';
import {Box, Card, CardContent, Container, Grid, Skeleton, Stack, Typography} from "@mui/material";
import {Metadata} from "next";
import {User} from "@/types/auth";
import TrainingStatsTimeSelector from "@/components/TrainingStatistics/TrainingStatsTimeSelector";
import {getAllTrainingHours} from "@/actions/trainingStats";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getTrainerOptions} from "@/lib/user";

export const metadata: Metadata = {
    title: 'Training Statistics | vZDC',
    description: 'vZDC training stats page',
};

async function TimeSelector() {
    const trainingStaff = await getTrainerOptions();
    return <TrainingStatsTimeSelector trainingStaff={trainingStaff as User[]}/>;
}

function TimeSelectorSkeleton() {
    return (
        <Card>
            <CardContent>
                <Stack direction={{xs: 'column', md: 'row',}} spacing={2} sx={{alignItems: "center",}}>
                    <Skeleton variant="rounded" height={56} width="100%"/>
                    <Skeleton variant="rounded" height={56} width="100%"/>
                    <Skeleton variant="rounded" height={56} width="100%"/>
                    <Box>
                        <Skeleton variant="rounded" height={42} width={100}/>
                    </Box>
                </Stack>
            </CardContent>
        </Card>
    );
}

async function AllTimeHours() {
    const totalHours = await getAllTrainingHours();
    return `${totalHours.toFixed(2)} hours`;
}

// the selector and the all-time hours stream in, so the statistics page below starts loading right away
export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isTrainingStaff);

    return (
        (<Container maxWidth="lg">
            <Stack direction="column" spacing={2}>
                <Grid container columns={4} spacing={2}>
                    <Grid
                        size={{
                            xs: 4,
                            sm: 2,
                            md: 3
                        }}>
                        <Suspense fallback={<TimeSelectorSkeleton/>}>
                            <TimeSelector/>
                        </Suspense>
                    </Grid>
                    <Grid
                        size={{
                            xs: 4,
                            sm: 2,
                            md: 1
                        }}>
                        <Card>
                            <CardContent>
                                <Typography>All-Time Hours</Typography>
                                <Typography variant="h6">
                                    <Suspense fallback={<Skeleton width="60%"/>}>
                                        <AllTimeHours/>
                                    </Suspense>
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid size={4}>
                        {children}
                    </Grid>
                </Grid>
            </Stack>
        </Container>)
    );
}