'use client';
import React from 'react';
import {GridColDef} from "@mui/x-data-grid";
import {Card, CardContent, Chip, Typography} from "@mui/material";
import DataTable, {containsOnlyFilterOperator, equalsOnlyFilterOperator} from "@/components/DataTable/DataTable";
import {fetchTrainingProgressionSteps} from "@/actions/trainingProgressionStep";
import TrainingProgressionStepDeleteButton
    from "@/components/TrainingProgressionStep/TrainingProgressionStepDeleteButton";
import TrainingProgressionStepEditButton from "@/components/TrainingProgressionStep/TrainingProgressionStepEditButton";
import TrainingProgressionStepForm, {StepLesson} from "@/components/TrainingProgressionStep/TrainingProgressionStepForm";

export default function TrainingProgressionStepTable({progressionId, allLessons}: {
    progressionId: string,
    allLessons: StepLesson[],
}) {

    const columns: GridColDef[] = [
        {
            field: 'lesson',
            flex: 1,
            headerName: 'Lesson',
            renderCell: (params) => {
                return (
                    <Chip
                        key={params.row.lesson.id}
                        label={params.row.lesson.identifier}
                        size="small"
                    />
                );
            },
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
        },
        {
            field: 'optional',
            flex: 1,
            headerName: 'Optional',
            type: 'boolean',
            filterOperators: [...equalsOnlyFilterOperator],
        },
        {
            field: 'order',
            flex: 1,
            headerName: 'Order',
            type: 'number',
            filterable: false,
        },
        {
            field: 'actions',
            type: 'actions',
            flex: 1,
            headerName: 'Actions',
            getActions: (params) => [
                <TrainingProgressionStepEditButton progressionId={progressionId}
                                                   trainingProgressionStep={params.row} allLessons={allLessons}
                                                   key="edit"/>,
                <TrainingProgressionStepDeleteButton trainingProgressionStep={params.row}
                                                     key="delete"/>,
            ],
        }
    ];

    return (
        <DataTable
            columns={columns}
            initialSort={[{field: 'order', sort: 'asc',}]}
            fetchData={async (pagination, sortModel, filter,) => {
                const fetchedSteps = await fetchTrainingProgressionSteps(progressionId, pagination, sortModel, filter);
                return {data: fetchedSteps[1], rowCount: fetchedSteps[0]};
            }}
        >
            <Card sx={{mt: 4}} variant="outlined">
                <CardContent>
                    <Typography variant="h6" gutterBottom>New Progression Step</Typography>
                    <TrainingProgressionStepForm allLessons={allLessons} progressionId={progressionId}/>
                </CardContent>
            </Card>
        </DataTable>
    );

}
