import React, {Suspense} from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import {Metadata} from "next";
import prisma from "@/lib/db";
import LessonFigSelector from "@/components/Lesson/LessonFigSelector";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export const metadata: Metadata = {
    title: 'Facility Instructor Guides | vZDC',
    description: 'vZDC facility instructor guides page',
};

async function Selector() {
    const lessons = await prisma.lesson.findMany({
        select: {
            id: true,
            identifier: true,
            name: true,
        },
        orderBy: {
            identifier: 'asc',
        },
    });

    return <LessonFigSelector lessons={lessons}/>;
}

// the lesson list streams in, so the guide below does not wait for it
export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5" sx={{mb: 2,}}>Facility Instructor Guides</Typography>
                    <Suspense fallback={<Skeleton variant="rounded" height={56}/>}>
                        <Selector/>
                    </Suspense>
                </CardContent>
            </Card>
            {children}
        </Stack>
    );
}
