import React from 'react';
import {Card, CardContent} from "@mui/material";
import TrainingSessionInformationSkeleton from "@/components/TrainingSession/TrainingSessionInformationSkeleton";

export default function Loading() {
    return (
        <Card>
            <CardContent>
                <TrainingSessionInformationSkeleton/>
            </CardContent>
        </Card>
    );
}
