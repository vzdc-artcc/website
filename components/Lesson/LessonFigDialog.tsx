'use client';
import React, {useRef, useState} from 'react';
import {
    Autocomplete,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    TextField,
    Typography
} from "@mui/material";
import {MenuBook} from "@mui/icons-material";
import {toast} from "react-toastify";
import {Lesson} from "@/generated/prisma/browser";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import {fetchLessonFig} from "@/actions/lesson";

type FigLesson = Pick<Lesson, 'id' | 'identifier' | 'name'>;

export default function LessonFigDialog({allLessons}: { allLessons: FigLesson[], }) {

    const [open, setOpen] = useState(false);
    const [lesson, setLesson] = useState<FigLesson | null>(null);
    const [fig, setFig] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    // the last lesson picked, so a slow response cannot replace the guide of a newer choice
    const latestLessonId = useRef<string | null>(null);

    const handleChange = async (newLesson: FigLesson | null) => {
        latestLessonId.current = newLesson?.id || null;
        setLesson(newLesson);
        setFig(null);
        setLoading(!!newLesson);

        if (!newLesson) {
            return;
        }

        try {
            const newFig = await fetchLessonFig(newLesson.id);
            if (latestLessonId.current === newLesson.id) {
                setFig(newFig);
                setLoading(false);
            }
        } catch {
            if (latestLessonId.current === newLesson.id) {
                toast.error("Could not load the facility instructor guide.");
                setLesson(null);
                setLoading(false);
            }
        }
    }

    return (
        <>
            <Button variant="outlined" color="inherit" startIcon={<MenuBook/>} onClick={() => setOpen(true)}>
                Look Up FIG
            </Button>
            <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
                <DialogTitle>Facility Instructor Guides</DialogTitle>
                <DialogContent>
                    <Autocomplete
                        sx={{my: 1,}}
                        options={allLessons}
                        getOptionLabel={(option) => `${option.identifier} - ${option.name}`}
                        getOptionKey={(option) => option.id}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        value={lesson}
                        onChange={(event, newValue) => handleChange(newValue)}
                        renderInput={(params) => <TextField {...params} label="Lesson"/>}
                    />
                    {loading && <Box sx={{display: 'flex', justifyContent: 'center', p: 2,}}><CircularProgress/></Box>}
                    {lesson && !loading && (fig?.trim() ? <MarkdownContent>{fig}</MarkdownContent> :
                        <Typography>There is no facility instructor guide for this lesson.</Typography>)}
                </DialogContent>
                <DialogActions>
                    <Button size="small" color="inherit" onClick={() => setOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
