'use client';
import React, {useState} from 'react';
import {Autocomplete, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField} from "@mui/material";
import {MenuBook, OpenInNew} from "@mui/icons-material";
import {Lesson} from "@/generated/prisma/browser";

type FigLesson = Pick<Lesson, 'id' | 'identifier' | 'name'>;

// Only picks the lesson. The guides are long, so they open on their own page in a new tab.
export default function LessonFigDialog({lessons}: { lessons: FigLesson[], }) {

    const [open, setOpen] = useState(false);
    const [lesson, setLesson] = useState<FigLesson | null>(null);

    return (
        <>
            <Button variant="outlined" color="inherit" startIcon={<MenuBook/>} onClick={() => setOpen(true)}>
                Look Up FIG
            </Button>
            <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>Facility Instructor Guides</DialogTitle>
                <DialogContent>
                    <Autocomplete
                        sx={{my: 1,}}
                        options={lessons}
                        noOptionsText="No lessons with a guide found"
                        getOptionLabel={(option) => `${option.identifier} - ${option.name}`}
                        getOptionKey={(option) => option.id}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        value={lesson}
                        onChange={(event, newValue) => setLesson(newValue)}
                        renderInput={(params) => <TextField {...params} label="Lesson" helperText="Lessons without a FIG, or with one that requires a higher rating, are not shown."/>}
                    />
                </DialogContent>
                <DialogActions>
                    <Button size="small" color="inherit" onClick={() => setOpen(false)}>Close</Button>
                    <Button variant="contained" size="small" startIcon={<OpenInNew/>} disabled={!lesson}
                            href={`/training/lessons/${lesson?.id}/fig`} target="_blank"
                            onClick={() => setOpen(false)}>Open FIG</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
