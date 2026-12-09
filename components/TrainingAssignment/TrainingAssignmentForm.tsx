'use client';
import React, {useState} from 'react';
import {TrainingAssignment} from "@/generated/prisma/browser";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {Autocomplete, Box, Chip, Stack, TextField} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import {toast} from "react-toastify";
import {saveTrainingAssignment} from "@/actions/trainingAssignment";
import {useRouter} from "next/navigation";
import type {TrainerOptionWithStudentCounts, UserOption} from "@/lib/user";

const getTrainerLabel = (trainer: TrainerOptionWithStudentCounts) => `${getRating(trainer.rating)} - ${trainer.primary}P ${trainer.secondary}S - ${trainer.firstName} ${trainer.lastName} (${trainer.cid})`;

export default function TrainingAssignmentForm({
                                                   trainingAssignment,
                                                   otherTrainerIds,
                                                   trainingRequestId,
                                                   studentId,
                                                   allUsers,
                                                   allTrainers,
                                                   disabled,
                                               }: {
    trainingAssignment?: Pick<TrainingAssignment, 'id' | 'primaryTrainerId'>,
    otherTrainerIds?: string[],
    trainingRequestId?: string,
    studentId?: string,
    allUsers: UserOption[],
    allTrainers: TrainerOptionWithStudentCounts[],
    disabled?: boolean,
}) {
    const [student, setStudent] = useState(studentId);
    const [primaryTrainer, setPrimaryTrainer] = useState(trainingAssignment?.primaryTrainerId);
    const [otherTrainers, setOtherTrainers] = useState(otherTrainerIds || []);
    const router = useRouter();

    const handleSubmit = async (formData: FormData) => {
        formData.set('id', trainingAssignment?.id || '');
        formData.set('trainingRequestId', trainingRequestId || '');
        formData.set('student', student || '');
        formData.set('primaryTrainer', primaryTrainer || '');
        formData.set('otherTrainers', otherTrainers.join(','));

        const {assignment, errors} = await saveTrainingAssignment(formData);

        if (errors) {
            toast(errors.map((error) => error.message).join('. '), {type: 'error'});
            return;
        }

        toast('Training assignment saved successfully!', {type: 'success'});
        if (!trainingAssignment || trainingRequestId) {
            router.push(`/training/assignments/${assignment.id}`);
        }
    };

    return (
        <form action={handleSubmit}>
            <Stack direction="column" spacing={2}>
                <Autocomplete
                    disabled={!!trainingRequestId || !!trainingAssignment || disabled}
                    options={allUsers}
                    getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.cid})`}
                    value={allUsers.find((u) => u.id === student) || null}
                    onChange={(event, newValue) => {
                        setStudent(newValue ? newValue.id : '');
                    }}
                    renderInput={(params) => <TextField {...params} required label="Student"/>}
                />
                <Autocomplete
                    options={allTrainers}
                    disabled={disabled}
                    getOptionLabel={getTrainerLabel}
                    value={allTrainers.find((u) => u.id === primaryTrainer) || null}
                    onChange={(event, newValue) => {
                        setPrimaryTrainer(newValue ? newValue.id : '');
                        if (newValue) {
                            setOtherTrainers((prev) => prev.filter((id) => id !== newValue.id));
                        }
                    }}
                    renderInput={(params) => <TextField {...params} required label="Primary Trainer"
                                                        helperText="Key: <RATING> - <# PRIMARY STUDENTS>P <# SECONDARY STUDENTS>S - <NAME + CID>"/>}
                />
                <Autocomplete
                    multiple
                    disabled={disabled}
                    options={allTrainers}
                    getOptionLabel={getTrainerLabel}
                    value={allTrainers.filter((u) => otherTrainers.includes(u.id))}
                    onChange={(event, newValue) => {
                        if (newValue.some((trainer) => trainer.id === primaryTrainer)) {
                            toast('Primary trainer cannot be selected as an additional trainer.', {type: 'error'});
                        } else {
                            setOtherTrainers(newValue.map((trainer) => trainer.id));
                        }
                    }}
                    renderValue={(value, getItemProps) =>
                        value.map((option, index) => {
                            const {key, ...itemProps} = getItemProps({index});
                            return (
                                <Chip {...itemProps} key={key}
                                      label={`${option.firstName} ${option.lastName}`}/>
                            );
                        })
                    }
                    renderInput={(params) => <TextField {...params} label="Other Trainers"
                                                        helperText="Key: <RATING> - <# PRIMARY STUDENTS>P <# SECONDARY STUDENTS>S - <NAME + CID>"/>}
                />
                {!disabled && <Box>
                    <FormSaveButton/>
                </Box>}
            </Stack>
        </form>
    );
}
