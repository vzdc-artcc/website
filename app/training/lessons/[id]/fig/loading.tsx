import React from 'react';
import {Stack} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import LessonFigAlert from "@/components/Lesson/LessonFigAlert";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            <LessonFigAlert/>
            <CardSkeleton lines={20}/>
        </Stack>
    );
}
