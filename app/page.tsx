import React, {Suspense} from "react";
import {Card, CardContent, Grid, Skeleton, Stack, Typography} from "@mui/material";
import {Roboto} from "next/font/google";
import Link from "next/link";
import {OpenInNew} from "@mui/icons-material";
import HeaderText from "@/components/Hero/HeaderText";
import BackgroundImage from "@/components/Hero/BackgroundImage";
import QuickLinksList from "@/components/Hero/QuickLinksList";
import HomeUpcomingEvents from "@/components/HomePage/HomeUpcomingEvents";
import HomeOnlineAtc from "@/components/HomePage/HomeOnlineAtc";
import HomeUpcomingAtc from "@/components/HomePage/HomeUpcomingAtc";
import HomeTopControllers from "@/components/HomePage/HomeTopControllers";
import HomeSoloEndorsements from "@/components/HomePage/HomeSoloEndorsements";
import HomeListSkeleton from "@/components/HomePage/HomeListSkeleton";

const headingFont = Roboto({subsets: ['latin'], weight: ['400']});

// the cards render at once, and each list streams in on its own
export default function Home() {
    return (
        <Grid container columns={8} spacing={4}>
            <BackgroundImage/>
            <Grid size={8}>
                <Card>
                    <CardContent>
                        <HeaderText/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 8,
                    lg: 6
                }}>
                <Card sx={{height: 600,}}>
                    <CardContent>
                        <Typography {...headingFont.style} variant="h5" sx={{mb: 1,}}>Upcoming Events</Typography>
                        <Suspense fallback={<Stack sx={{px: 4,}}>
                            <Skeleton variant="rounded" height={400}/>
                            <Skeleton variant="text" width="50%" sx={{mt: 1, fontSize: '1.25rem',}}/>
                            <Skeleton variant="text" width="25%"/>
                        </Stack>}>
                            <HomeUpcomingEvents/>
                        </Suspense>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 8,
                    lg: 2
                }}>
                <Card sx={{height: 600,}}>
                    <CardContent>
                        <Typography {...headingFont.style} variant="h5" sx={{mb: 1,}}>Quick Links</Typography>
                        <QuickLinksList/>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 8,
                    lg: 2
                }}>
                <Stack direction="column" spacing={4} sx={{height: 600,}}>
                    <Card sx={{height: '50%', overflowY: 'auto',}}>
                        <CardContent>
                            <Typography {...headingFont.style} variant="h5" sx={{mb: 1,}}>Online ATC</Typography>
                            <Suspense fallback={<HomeListSkeleton rows={2}/>}>
                                <HomeOnlineAtc/>
                            </Suspense>
                        </CardContent>
                    </Card>
                    <Card sx={{height: '50%', overflowY: 'auto',}}>
                        <CardContent>
                            <Typography {...headingFont.style} variant="h5" sx={{mb: 1,}}>Upcoming ATC
                                <Link href="/bookings/calendar"
                                      style={{color: 'inherit', textDecoration: 'none',}}><OpenInNew fontSize="small"
                                                                                                     sx={{ml: 1,}}/></Link></Typography>
                            <Suspense fallback={<HomeListSkeleton rows={2}/>}>
                                <HomeUpcomingAtc/>
                            </Suspense>
                        </CardContent>
                    </Card>
                </Stack>
            </Grid>
            <Grid
                size={{
                    xs: 8,
                    lg: 4
                }}>
                <Card sx={{height: 600, overflowY: 'auto',}}>
                    <CardContent>
                        <Typography {...headingFont.style} variant="h5" sx={{mb: 1,}}>Top 3 Controllers</Typography>
                        <Suspense fallback={<HomeListSkeleton rows={3} height={96}/>}>
                            <HomeTopControllers/>
                        </Suspense>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 8,
                    lg: 2
                }}>
                <Card sx={{height: 600, overflowY: 'auto',}}>
                    <CardContent>
                        <Typography {...headingFont.style} variant="h5" sx={{mb: 1,}}>Solo Endorsements</Typography>
                        <Suspense fallback={<HomeListSkeleton rows={3} height={104}/>}>
                            <HomeSoloEndorsements/>
                        </Suspense>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    );
}
