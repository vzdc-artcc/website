'use client';
import React, {useState} from 'react';
import {Lesson, TrainingProgressionStep} from "@/generated/prisma/browser";
import Form from "next/form";
import {Autocomplete, Box, FormControlLabel, Stack, Switch, TextField} from "@mui/material";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {createOrUpdateTrainingProgressionStep} from "@/actions/trainingProgressionStep";
import {toast} from "react-toastify";
import {useDataTableRefresh} from "@/components/DataTable/DataTable";

export type StepLesson = Pick<Lesson, 'id' | 'identifier' | 'name'>;

export default function TrainingProgressionStepForm({
                                                        allLessons,
                                                        progressionId,
                                                        trainingProgressionStep,
                                                        onSubmit
                                                    }: {
    allLessons: StepLesson[],
    progressionId: string,
    trainingProgressionStep?: Pick<TrainingProgressionStep, 'id' | 'lessonId' | 'optional'>,
    onSubmit?: () => void
}) {

    const [selectedLesson, setSelectedLesson] = useState(() => allLessons.find((l) => l.id === trainingProgressionStep?.lessonId) || null);
    const [optional, setOptional] = useState<boolean>(trainingProgressionStep?.optional || false);

    const refreshTable = useDataTableRefresh();

    const handleSubmit = async (data: FormData) => {
        if (!selectedLesson) {
            toast.error('Please select a lesson');
            return;
        }

        data.set('lessonId', selectedLesson.id);

        const {errors} = await createOrUpdateTrainingProgressionStep(data);

        if (errors) {
            toast.error(errors.map((e) => e.message).join('. '));
            return;
        }

        toast.success(`Training progression step saved successfully`);
        setSelectedLesson(null);
        setOptional(false);
        onSubmit?.();
        await refreshTable?.();
    }

    return (
        <Form action={handleSubmit}>
            <input type="hidden" name="stepId" value={trainingProgressionStep?.id || ''}/>
            <input type="hidden" name="progressionId" value={progressionId}/>
            <Stack direction="column" spacing={2}>
                <Autocomplete
                    options={allLessons}
                    getOptionLabel={(option) => `${option.identifier} - ${option.name}`}
                    value={selectedLesson}
                    onChange={(event, newValue) => {
                        setSelectedLesson(newValue);
                    }}
                    renderInput={(params) => <TextField {...params} label="Lesson (search name or identifier)"/>}
                />
                <FormControlLabel name="optional"
                                  control={<Switch checked={optional} onChange={(e, c) => setOptional(c)}/>}
                                  label="Optional?"/>
                <Box>
                    <FormSaveButton/>
                </Box>
            </Stack>
        </Form>
    );

}