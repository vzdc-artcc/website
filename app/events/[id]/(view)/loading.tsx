import React from 'react';
import {Card, CardContent, Container, Skeleton, Stack, Typography} from "@mui/material";

export default function Loading() {
    return (
        <Container maxWidth="md">
            <Stack direction="column" spacing={2}>
                <Card>
                    <CardContent>
                        <Skeleton variant="rounded" height={400}/>
                        <Typography variant="h5" sx={{mt: 2,}}><Skeleton width="50%"/></Typography>
                        <Skeleton width="40%"/>
                        <Skeleton width="30%" sx={{mb: 4,}}/>
                        <Skeleton/>
                        <Skeleton/>
                        <Skeleton width="80%"/>
                    </CardContent>
                </Card>
            </Stack>
        </Container>
    );
}
