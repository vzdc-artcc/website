import React, {Suspense} from 'react';
import {User} from "@/types/auth";
import {Button, Card, CardContent, Stack, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";
import prisma from "@/lib/db";
import Link from "next/link";
import {KeyboardArrowRight} from "@mui/icons-material";
import TrainingSessionStudentTable from "@/components/TrainingSession/TrainingSessionStudentTable";

export default async function TrainingCard({user}: { user: User, }) {

    const numSessions = await prisma.trainingSession.count({
        where: {
            studentId: user.id,
        },
    });

    return (
        <Card>
            <CardContent>
                <Typography variant="h6">Training Tickets</Typography>
                {numSessions === 0 && <Typography sx={{mt: 1,}}>You do not have any training sessions.</Typography>}
                {numSessions > 0 && <Typography sx={{my: 1,}}>All times in {user.timezone}</Typography>}
                {numSessions > 0 && <Suspense fallback={<TrainingTicketsTableSkeleton/>}>
                    <TrainingSessionStudentTable user={user} take={5}/>
                </Suspense>}
                {numSessions > 5 && <Stack
                    direction="row"
                    sx={{
                        justifyContent: "flex-end",
                        mt: 1
                    }}>
                    <Link href="/profile/training" style={{color: 'inherit', textDecoration: 'none',}}>
                        <Button color="inherit" endIcon={<KeyboardArrowRight/>}>View all Training</Button>
                    </Link>
                </Stack>}
            </CardContent>
        </Card>
    );

}

const TrainingTicketsTableSkeleton = () => (
    <TableSkeleton headers={['Trainer', 'Start', 'End', 'Duration', 'Lessons', 'Mistakes', 'Actions']}/>
);

export function TrainingCardSkeleton() {
    return (
        <Card>
            <CardContent>
                <Typography variant="h6">Training Tickets</Typography>
                <Typography sx={{my: 1,}}>&nbsp;</Typography>
                <TrainingTicketsTableSkeleton/>
            </CardContent>
        </Card>
    );
}
