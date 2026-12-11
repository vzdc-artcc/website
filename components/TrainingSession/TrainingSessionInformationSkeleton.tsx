import React from 'react';
import {Box, Card, CardContent, Skeleton, Stack, Typography} from "@mui/material";

// the same outline as TrainingSessionInformation: the summary, the lessons and the comments
export default function TrainingSessionInformationSkeleton() {
    return (
        <Stack direction="column" spacing={2}>
            <Box>
                <Typography variant="h5"><Skeleton width="50%"/></Typography>
                <Skeleton width="30%"/>
                <Skeleton width="40%"/>
                <Skeleton width="35%"/>
            </Box>
            <Card variant="outlined">
                <CardContent>
                    <Typography variant="h6" sx={{mb: 1,}}>Lessons</Typography>
                    <Stack direction="column" spacing={1}>
                        <Skeleton variant="rounded" height={48}/>
                        <Skeleton variant="rounded" height={48}/>
                    </Stack>
                </CardContent>
            </Card>
            <Card variant="outlined">
                <CardContent>
                    <Typography variant="h6">Comments</Typography>
                    <Skeleton/>
                    <Skeleton/>
                    <Skeleton width="60%"/>
                </CardContent>
            </Card>
        </Stack>
    );
}
