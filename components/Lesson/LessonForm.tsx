'use client';
import React from 'react';
import {Lesson} from "@/generated/prisma/browser";
import {Box, FormControlLabel, FormGroup, Grid, MenuItem, Switch, TextField, Typography} from "@mui/material";
import RichMarkdownEditor from "@/components/Markdown/RichMarkdownEditor";
import {createOrUpdateLessonDetails} from "@/actions/lesson";
import {toast} from "react-toastify";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {getRating} from "@/lib/vatsim";
import {useRouter} from 'next/navigation';

// the ratings that VATSIM still gives out, S1 to I3
const FIG_MIN_RATINGS = [2, 3, 4, 5, 7, 8, 10];

export default function LessonForm({lesson}: { lesson?: Lesson, }) {

    const router = useRouter();
    const [description, setDescription] = React.useState<string>(lesson?.description || '')
    const [traineePreparation, setTraineePreparation] = React.useState<string>(lesson?.traineePreparation || '');
    const [fig, setFig] = React.useState<string>(lesson?.fig || '');

    const handleSubmit = async (formData: FormData) => {
        const {id, errors,} = await createOrUpdateLessonDetails(formData);

        if (errors) {
            toast(errors.map((e) => e.message).join(".  "), {type: 'error'});
            return;
        }

        if (!lesson?.id) {
            router.replace(`/training/lessons/${id}/edit`);
        }
        toast("Lesson saved successfully!", {type: 'success'});
    }

    return (
        (<form action={handleSubmit}>
            <input type="hidden" name="lessonId" value={lesson?.id || ''}/>
            <input type="hidden" name="description" value={description}/>
            <input type="hidden" name="traineePreparation" value={traineePreparation}/>
            <input type="hidden" name="fig" value={fig}/>
            <Grid container columns={2} spacing={2}>
                <Grid
                    size={{
                        xs: 2,
                        md: 1
                    }}>
                    <TextField fullWidth variant="filled" name="identifier" label="Indentifier"
                               defaultValue={lesson?.identifier || ''} required/>
                </Grid>
                <Grid
                    size={{
                        xs: 2,
                        md: 1
                    }}>
                    <TextField fullWidth variant="filled" name="name" label="Name" defaultValue={lesson?.name || ''}
                               required/>
                </Grid>
                <Grid
                    size={{
                        xs: 2,
                        md: 1
                    }}>
                    <TextField fullWidth variant="filled" name="facility" label="Facility"
                               defaultValue={lesson?.facility || ''} required/>
                </Grid>
                <Grid
                    size={{
                        xs: 2,
                        md: 1
                    }}>
                    <TextField fullWidth variant="filled" name="position" label="Position"
                               defaultValue={lesson?.position || ''} required/>
                </Grid>
                <Grid
                    size={{
                        xs: 2,
                    }}>
                    <TextField variant="filled" name="duration" type="number" label="Duration (minutes)"
                               defaultValue={lesson?.duration || 0} required helperText="Give an approximation"/>
                </Grid>
                <Grid
                    size={{
                        xs: 2,
                        md: 1
                    }}>
                    <TextField
                        select
                        label="Location"
                        name="location"
                        required
                        defaultValue={lesson?.location || 2}
                        helperText="This is for VATUSA"
                    >
                        <MenuItem value={0}>
                            Classroom
                        </MenuItem>
                        <MenuItem value={1}>
                            Live
                        </MenuItem>
                        <MenuItem value={2}>
                            Sweatbox
                        </MenuItem>
                    </TextField>
                </Grid>
                <Grid size={2}>
                    <FormGroup>
                        <FormControlLabel control={<Switch defaultChecked={lesson?.instructorOnly}/>}
                                          name="instructorOnly" label="Mark as VATUSA OTS?"/>
                        <FormControlLabel control={<Switch defaultChecked={lesson?.notifyInstructorOnPass}/>}
                                          name="notifyInstructorOnPass" label="Notify Instructors on PASS?"/>
                        <FormControlLabel control={<Switch defaultChecked={lesson?.releaseRequestOnPass}/>}
                                          name="releaseRequestOnPass"
                                          label="Submit trainer release request on home controller PASS?"/>
                    </FormGroup>
                </Grid>
                <Grid size={2}>
                    <Box sx={{maxWidth: '900px',}}>
                        <Typography variant="subtitle1" sx={{mb: 1,}}>Description</Typography>
                        <RichMarkdownEditor
                            value={description}
                            onChange={(d) => setDescription(d)}
                        />
                    </Box>
                </Grid>
                <Grid size={2}>
                    <Box sx={{maxWidth: '900px',}}>
                        <Typography variant="subtitle1" sx={{mb: 1,}}>Trainee Preparation</Typography>
                        <RichMarkdownEditor
                            value={traineePreparation}
                            onChange={(d) => setTraineePreparation(d)}
                        />
                    </Box>
                </Grid>
                <Grid size={2}>
                    <Box sx={{maxWidth: '900px',}}>
                        <Typography variant="subtitle1" sx={{mb: 1,}}>Facility Instructor Guide</Typography>
                        <TextField
                            select
                            fullWidth
                            variant="filled"
                            label="Minimum Rating"
                            name="figMinRating"
                            defaultValue={lesson?.figMinRating ?? ''}
                            slotProps={{select: {displayEmpty: true,}, inputLabel: {shrink: true,},}}
                            helperText="Training staff below this VATSIM rating cannot view the guide. Staff who can edit lessons can always read it in this form."
                            sx={{mb: 2,}}
                        >
                            <MenuItem value="">No minimum</MenuItem>
                            {FIG_MIN_RATINGS.map((rating) => (
                                <MenuItem key={rating} value={rating}>{getRating(rating)}</MenuItem>
                            ))}
                        </TextField>
                        <RichMarkdownEditor
                            value={fig}
                            onChange={(d) => setFig(d)}
                        />
                    </Box>
                </Grid>
                <Grid size={2}>
                    <FormSaveButton/>
                </Grid>
            </Grid>
        </form>)
    );

}