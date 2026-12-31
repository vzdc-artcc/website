import React from 'react';
import {Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Stack direction="row" sx={{justifyContent: "space-between", alignItems: "center", mb: 1,}}>
                        <Typography variant="h5">Your Upcoming Sessions</Typography>
                        <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap', justifyContent: 'flex-end',}}>
                            <Skeleton variant="rounded" width={140} height={36}/>
                            <Skeleton variant="rounded" width={185} height={36}/>
                        </Stack>
                    </Stack>
                    <TableSkeleton rows={3}
                                   headers={['Time', 'Mins', 'Student', 'Trainer(s)', 'Prep', 'Box', 'Lesson(s)', 'Notes', 'Actions']}/>
                </CardContent>
            </Card>
            {['Primary Students', 'Other Students'].map((title) => (
                <Card key={title}>
                    <CardContent>
                        <Typography variant="h5" sx={{mb: 1,}}>{title}</Typography>
                        <TableSkeleton rows={3}
                                       headers={['Name', 'Rating', 'Last Session Date', 'Last Session Lesson(s)', 'Future Session', 'Actions']}/>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    );
}
