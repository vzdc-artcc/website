'use client';
import React, {useState} from 'react';
import {PerformanceIndicatorTemplate} from "@/generated/prisma/browser";
import Form from "next/form";
import {Autocomplete, Box, TextField} from "@mui/material";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {updateLessonIndicator} from "@/actions/lesson";
import {toast} from "react-toastify";

export default function LessonPerformanceIndicatorForm({lessonId, performanceIndicators, performanceIndicatorId}: {
    lessonId: string,
    performanceIndicators: Pick<PerformanceIndicatorTemplate, 'id' | 'name'>[],
    performanceIndicatorId?: string,
}) {

    const [selectedPerformanceIndicator, setSelectedPerformanceIndicator] = useState(() => performanceIndicators.find((pi) => pi.id === performanceIndicatorId) || null);

    const handleSubmit = async () => {
        await updateLessonIndicator(lessonId, selectedPerformanceIndicator?.id);

        toast.success('Performance Indicator updated.');
    }

    return (
        <Form action={handleSubmit}>
            <Autocomplete
                options={performanceIndicators}
                getOptionLabel={(option) => `${option.name}`}
                value={selectedPerformanceIndicator}
                onChange={(event, newValue) => {
                    setSelectedPerformanceIndicator(newValue);
                }}
                renderInput={(params) => <TextField {...params} label="Performance Indicator" variant="filled"/>}
            />
            <Box sx={{mt: 2,}}>
                <FormSaveButton/>
            </Box>
        </Form>
    );

}
