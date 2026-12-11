import React, {Suspense} from 'react';
import {Card, CardContent, Container, Grid, Skeleton, Stack, Typography} from "@mui/material";
import {getAllTimeHours} from "@/lib/hours";
import StatisticsTimeSelector from "@/components/Statistics/StatisticsTimeSelector";
import {Metadata} from "next";
import prisma from "@/lib/db";

export const metadata: Metadata = {
    title: 'Statistics | vZDC',
    description: 'vZDC stats page',
};

async function StatisticsSelector() {
    const controllers = await prisma.user.findMany({
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
        },
        where: {
            controllerStatus: {
                not: "NONE",
            },
            OR: [
                {
                    hiddenFromRoster: null,
                },
                {
                    hiddenFromRoster: {
                        not: true,
                    },
                },
            ],
        },
    });

    return <StatisticsTimeSelector controllers={controllers}/>;
}

async function AllTimeHours() {
    const allTimeHours = await getAllTimeHours();

    return <Typography variant="h6">{allTimeHours.toFixed(3)} hours</Typography>;
}

// the selector and the all-time total stream in, so the statistics below do not wait for them
export default function Layout({children}: { children: React.ReactNode }) {
    return (
        <Container maxWidth="lg">
            <Stack direction="column" spacing={2}>
                <Grid container columns={4} spacing={2}>
                    <Grid
                        size={{
                            xs: 4,
                            sm: 2,
                            md: 3
                        }}>
                        <Suspense fallback={<Skeleton variant="rounded" height={120}/>}>
                            <StatisticsSelector/>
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
                                <Suspense fallback={<Typography variant="h6"><Skeleton/></Typography>}>
                                    <AllTimeHours/>
                                </Suspense>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid size={4}>
                        {children}
                    </Grid>
                </Grid>
            </Stack>
        </Container>
    );
}
