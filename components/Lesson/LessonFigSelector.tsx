'use client';
import React from 'react';
import {Autocomplete, TextField} from "@mui/material";
import {useParams, useRouter} from "next/navigation";
import {Lesson} from "@/generated/prisma/browser";

export default function LessonFigSelector({lessons}: { lessons: Pick<Lesson, 'id' | 'identifier' | 'name'>[], }) {

    const router = useRouter();
    const {id} = useParams<{ id?: string, }>();

    return (
        <Autocomplete
            options={lessons}
            getOptionLabel={(option) => `${option.identifier} - ${option.name}`}
            getOptionKey={(option) => option.id}
            value={lessons.find((l) => l.id === id) || null}
            onChange={(event, newValue) => router.push(newValue ? `/training/figs/${newValue.id}` : '/training/figs')}
            renderInput={(params) => <TextField {...params} label="Lesson"/>}
        />
    );
}
