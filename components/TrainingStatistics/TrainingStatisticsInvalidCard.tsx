import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";

export default function TrainingStatisticsInvalidCard({title, message}: { title: string, message: string, }) {
    return (
        <Card>
            <CardContent>
                <Typography variant="h4">{title}</Typography>
                <Typography sx={{mt: 1,}}>{message}</Typography>
            </CardContent>
        </Card>
    );
}
