import React from 'react';
import {Box, Card, CardContent, Skeleton} from "@mui/material";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <Box sx={{mb: 2,}}>
                    <Skeleton width={250} height={38}/>
                </Box>
                <Skeleton variant="rounded" height={650}/>
            </CardContent>
        </Card>
    );
}
