'use client';
import React, {useRef, useState} from 'react';
import {Lesson} from "@/generated/prisma/browser";
import {Alert, Autocomplete, Button, CircularProgress, Grid, TextField} from "@mui/material";
import LessonRubricGridInteractive, {CriteriaWithCells} from "@/components/Lesson/LessonRubricGridInteractive";
import {getCriteriaForLesson} from "@/actions/trainingSessionFormHelper";
import {toast} from "react-toastify";
import {Check} from "@mui/icons-material";

export type TicketLesson = Pick<Lesson, 'id' | 'identifier' | 'name'>;

export type TicketScore = {
    criteriaId: string,
    cellId: string,
    passed: boolean,
};

export default function TrainingTicketForm({allLessons, lesson, criteria: initialCriteria, scores, onSubmit}: {
    allLessons: TicketLesson[],
    lesson?: TicketLesson,
    criteria?: CriteriaWithCells[],
    scores?: TicketScore[],
    onSubmit: (lesson: TicketLesson, criteria: CriteriaWithCells[], scores: TicketScore[]) => boolean
}) {

    const [selectedLesson, setSelectedLesson] = useState<TicketLesson | null>(lesson || null);
    const [criteria, setCriteria] = useState<CriteriaWithCells[] | undefined>(initialCriteria);
    const [rubricScores, setRubricScores] = useState<TicketScore[]>(scores || []);
    const requestedLessonId = useRef<string>(undefined);

    const selectLesson = async (newLesson: TicketLesson | null) => {
        setSelectedLesson(newLesson);
        setCriteria(undefined);
        setRubricScores([]);
        requestedLessonId.current = newLesson?.id;

        if (!newLesson) return;

        const newCriteria = await getCriteriaForLesson(newLesson.id);

        // ignore the criteria of a lesson that was changed again while it was loading
        if (requestedLessonId.current === newLesson.id) {
            setCriteria(newCriteria);
        }
    }

    const handleSubmit = () => {
        if (!selectedLesson || !criteria) {
            toast('Please select a lesson', {type: 'error'});
            return;
        }
        const success = onSubmit(selectedLesson, criteria, rubricScores.length !== criteria.length ?
            criteria.map((criterion) => ({
                criteriaId: criterion.id,
                cellId: criterion.cells.find((cell) => cell.points === 0)?.id || '',
                passed: false,
            })) : rubricScores);
        if (success && !scores) {
            selectLesson(null).then();
        }
    }

    return (
        <Grid container columns={2} spacing={2}>
            <Grid size={2}>
                <Autocomplete
                    disabled={!!scores}
                    options={allLessons}
                    getOptionLabel={(option) => `${option.identifier} - ${option.name}`}
                    value={selectedLesson}
                    onChange={(event, newValue) => {
                        selectLesson(newValue).then();
                    }}
                    renderInput={(params) => <TextField {...params} label="Lesson (search name or identifier)"/>}
                />
            </Grid>
            <Grid size={2}>
                {selectedLesson && !criteria && <CircularProgress/>}
                {selectedLesson && criteria &&
                    <LessonRubricGridInteractive key={selectedLesson.id} criteria={criteria} scores={scores}
                                                 updateScores={(scores) => {
                                                     setRubricScores(criteria.map((criterion) => ({
                                                         criteriaId: criterion.id,
                                                         cellId: criterion.cells.find((cell) => cell.points === scores[criterion.id])?.id || '',
                                                         passed: scores[criterion.id] >= criterion.passing,
                                                     })));
                                                 }}/>}
            </Grid>
            <Grid size={2}>
                <Button variant="contained" onClick={handleSubmit} startIcon={<Check/>}>Save Ticket</Button>
            </Grid>
            <Grid size={2}>
                <Alert severity="warning">
                    If the lesson pass standards, criteria, or rubric cells have changed after the ticket was previously
                    saved, the ticket will be re-scored with the new criteria.
                </Alert>
            </Grid>
        </Grid>
    );

}
