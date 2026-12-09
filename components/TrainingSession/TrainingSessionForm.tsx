'use client';
import React, {useState} from 'react';
import {
    OtsRecommendation,
    TrainerReleaseRequest,
    TrainingSession,
    TrainingSessionPerformanceIndicator,
    TrainingSessionPerformanceIndicatorCategory,
    TrainingSessionPerformanceIndicatorCriteria
} from "@/generated/prisma/browser";
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Alert,
    Autocomplete,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Divider,
    FormControlLabel,
    Grid,
    IconButton,
    Stack,
    Switch,
    TextField,
    Typography,
    useTheme
} from "@mui/material";
import {useRouter, useSearchParams} from "next/navigation";
import {DateTimePicker, LocalizationProvider} from "@mui/x-date-pickers";
import dayjs from "dayjs";
import {AdapterDayjs} from "@mui/x-date-pickers/AdapterDayjs";
import TrainingTicketForm, {TicketLesson, TicketScore} from "@/components/TrainingSession/TrainingTicketForm";
import {Add, Delete, ExpandMore} from "@mui/icons-material";
import {toast} from "react-toastify";
import MarkdownEditor from "@uiw/react-markdown-editor";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {createOrUpdateTrainingSession} from "@/actions/trainingSession"
import utc from "dayjs/plugin/utc";
import TrainingSessionPerformanceIndicatorForm
    from "@/components/TrainingSession/TrainingSessionPerformanceIndicatorForm";
import timezone from "dayjs/plugin/timezone";
import TrainingSessionAfterSubmitDialogs, {
    RosterChangeWithAll
} from "@/components/TrainingSession/TrainingSessionAfterSubmitDialogs";
import {CriteriaWithCells} from "@/components/Lesson/LessonRubricGridInteractive";
import type {TrainingSessionFormData} from "@/lib/trainingSession";

dayjs.extend(utc);
dayjs.extend(timezone);

export type TrainingSessionIndicatorCategoryWithAll = TrainingSessionPerformanceIndicatorCategory & {
    criteria: TrainingSessionPerformanceIndicatorCriteria[],
}

export type TrainingSessionIndicatorWithAll = TrainingSessionPerformanceIndicator & {
    categories: TrainingSessionIndicatorCategoryWithAll[],
}

type FormTicket = {
    lesson: TicketLesson,
    criteria: CriteriaWithCells[],
    scores: TicketScore[],
    passed: boolean,
};

export default function TrainingSessionForm({timeZone, trainingSession, data}: {
    timeZone: string,
    trainingSession?: Pick<TrainingSession, 'id' | 'studentId' | 'start' | 'end' | 'additionalComments' | 'trainerComments' | 'enableMarkdown'>,
    data: TrainingSessionFormData,
}) {

    const router = useRouter();
    const theme = useTheme();
    const searchParams = useSearchParams();

    const [afterRelease, setAfterRelease] = useState<TrainerReleaseRequest>();
    const [afterRosterUpdates, setAfterRosterUpdates] = useState<RosterChangeWithAll[]>();
    const [otsRec, setOtsRec] = useState<OtsRecommendation>();
    const renderAfterDialogs = !!afterRelease || !!afterRosterUpdates || !!otsRec;

    const [student, setStudent] = useState<string>(trainingSession?.studentId || searchParams.get('student') || '');
    const [start, setStart] = useState<Date>(trainingSession?.start || new Date());
    const [end, setEnd] = useState<Date>(trainingSession?.end || new Date());
    const [performanceIndicator, setPerformanceIndicator] = useState<TrainingSessionIndicatorWithAll>();
    const [agreeEditPerformanceIndicator, setAgreeEditPerformanceIndicator] = useState(false);
    const [trainingTickets, setTrainingTickets] = useState<FormTicket[]>(data.tickets);
    const [additionalTrainers, setAdditionalTrainers] = useState<{
        trainerId: string,
        description: string,
    }[]>(data.additionalTrainers);
    const [additionalTrainerSelected, setAdditionalTrainerSelected] = useState<string>('');
    const [additionalTrainerDescription, setAdditionalTrainerDescription] = useState<string>('');
    const [additionalNotes, setAdditionalNotes] = useState<string>(trainingSession?.additionalComments || '');
    const [trainerNotes, setTrainerNotes] = useState<string>(trainingSession?.trainerComments || '');
    const [enableMarkdown, setEnableMarkdown] = useState<boolean>(!!trainingSession?.enableMarkdown);

    const usersById = new Map([...data.students, ...data.trainers].map((u) => [u.id, u]));
    const yourStudentIds = new Set(data.yourStudentIds);
    const additionalTrainerIds = additionalTrainers.map((t) => t.trainerId);

    const handleSubmit = async () => {

        const {
            release,
            rosterUpdates,
            otsRec,
            errors
        } = await createOrUpdateTrainingSession(
            student,
            start,
            end,
            trainingTickets.map((ticket) => ({
                lessonId: ticket.lesson.id,
                scores: ticket.scores,
            })),
            additionalTrainers,
            additionalNotes,
            trainerNotes,
            enableMarkdown,
            trainingSession ? (agreeEditPerformanceIndicator ? performanceIndicator : undefined) : performanceIndicator,
            trainingSession?.id);

        if (errors) {
            toast(errors.map((e) => e.message).join(".  "), {type: 'error'});
            return;
        }

        toast("Training session saved successfully!", {type: 'success'});

        if (release || rosterUpdates || otsRec) {
            setAfterRelease(release);
            setAfterRosterUpdates(rosterUpdates);
            setOtsRec(otsRec)
        } else {
            redirect();
        }
    }

    const redirect = () => {
        if (trainingSession) {
            router.replace(`/training/sessions/${trainingSession.id}`);
        } else {
            router.replace(`/training/sessions`);
        }
    }

    const addAdditionalTrainer = () => {
        if (!additionalTrainerSelected || !additionalTrainerDescription) {
            toast.error("All fields are required.");
            return;
        }

        setAdditionalTrainers((prev => [...prev, {
            trainerId: additionalTrainerSelected,
            description: additionalTrainerDescription.toUpperCase(),
        }]));

        setAdditionalTrainerSelected('');
        setAdditionalTrainerDescription('');
        toast.success("Additional Trainer added!");
    }

    const removeAdditionalTrainer = (trainerId: string) => {
        setAdditionalTrainers((prev => prev.filter((t) => t.trainerId !== trainerId)));
    }

    const saveTicket = (index: number, lesson: TicketLesson, criteria: CriteriaWithCells[], scores: TicketScore[]) => {
        if (trainingTickets.some((t, i) => i !== index && t.lesson.id === lesson.id)) {
            toast('Lesson already added', {type: 'error'});
            return false;
        }

        const ticket = {
            lesson,
            criteria,
            scores,
            passed: scores.every((score) => score.passed),
        };

        setTrainingTickets((prev) => index === prev.length ? [...prev, ticket] : prev.map((t, i) => i === index ? ticket : t));
        toast('Ticket saved', {type: 'success'});
        return true;
    }

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            {renderAfterDialogs &&
                <TrainingSessionAfterSubmitDialogs onAllClose={redirect} release={afterRelease} otsRec={otsRec}
                                                   rosterChanges={afterRosterUpdates}/>}
            <form action={handleSubmit}>
                <Grid container columns={2} spacing={2}>
                    <Grid size={2}>
                        <Autocomplete
                            options={data.students}
                            groupBy={(option) =>
                                yourStudentIds.has(option.id) ? 'Your Students' : 'All Students'
                            }
                            getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.cid})`}
                            value={usersById.get(student) || null}
                            onChange={(event, newValue) => {
                                setStudent(newValue ? newValue.id : '');
                            }}
                            renderInput={(params) => <TextField {...params} label="Student"/>}
                        />
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <DateTimePicker ampm={false} label="Start" value={dayjs.utc(start).tz(timeZone)}
                                        onChange={(d) => setStart(d?.toDate() || new Date())}/>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <DateTimePicker ampm={false} label="End" value={dayjs.utc(end).tz(timeZone)}
                                        onChange={(d) => setEnd(d?.toDate() || new Date())}/>
                    </Grid>
                    <Grid size={2}>
                        <Accordion variant="outlined">
                            <AccordionSummary expandIcon={<ExpandMore/>}>
                                <Typography variant="h6">Additional Trainers</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography variant="subtitle2" sx={{mb: 2,}}>Additional trainers will not receive hours
                                    for this session. You will be considered the primary trainer for this training
                                    session.</Typography>
                                <Autocomplete
                                    options={data.trainers.filter((u) => u.id !== student && !additionalTrainerIds.includes(u.id))}
                                    getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.operatingInitials})`}
                                    value={usersById.get(additionalTrainerSelected) || null}
                                    onChange={(_event, newValue) => {
                                        setAdditionalTrainerSelected(newValue ? newValue.id : '');
                                    }}
                                    renderInput={(params) => <TextField {...params} label="Trainer"/>}
                                />
                                <TextField variant="outlined" fullWidth label="Desciption"
                                           placeholder="What did this trainer do (commands, voices, mentor training, etc.)?"
                                           value={additionalTrainerDescription} onChange={(e) => {
                                    setAdditionalTrainerDescription(e.target.value || '');
                                }} sx={{my: 2,}} slotProps={{
                                    htmlInput: {maxLength: 100,},
                                }}/>
                                <Button variant="contained" size="small" onClick={addAdditionalTrainer}
                                        startIcon={<Add/>}>Add</Button>
                                <Divider sx={{my: 2,}}/>
                                {additionalTrainers.length === 0 &&
                                    <Typography>No additional trainers added.</Typography>}
                                {additionalTrainers.map((at) =>
                                    <Typography key={at.trainerId}>{usersById.get(at.trainerId)?.fullName} - {at.description}
                                        <IconButton size="small"
                                                    onClick={() => removeAdditionalTrainer(at.trainerId)}><Delete
                                            fontSize="inherit"/></IconButton></Typography>)}
                            </AccordionDetails>
                        </Accordion>
                    </Grid>
                    <Grid size={2}>
                        {trainingTickets.length > 0 && <Card variant="outlined">
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 2,}}>Training Ticket(s)</Typography>
                                {trainingTickets.map((ticket, index) => (
                                    <Accordion key={ticket.lesson.id}>
                                        <AccordionSummary expandIcon={<ExpandMore/>}>
                                            <Stack direction="row" spacing={1} sx={{
                                                alignItems: "center"
                                            }}>
                                                <Typography>{ticket.lesson.identifier} - {ticket.lesson.name}</Typography>
                                                <IconButton
                                                    onClick={() => setTrainingTickets((prev) => prev.filter((t, i) => i !== index))}>
                                                    <Delete/>
                                                </IconButton>
                                                <Chip label={ticket.passed ? 'PASS' : 'FAIL'}
                                                      color={ticket.passed ? 'success' : 'error'}/>
                                            </Stack>
                                        </AccordionSummary>
                                        <AccordionDetails>
                                            <TrainingTicketForm allLessons={data.lessons}
                                                                lesson={ticket.lesson}
                                                                criteria={ticket.criteria}
                                                                scores={ticket.scores}
                                                                onSubmit={(lesson, criteria, scores) => saveTicket(index, lesson, criteria, scores)}/>
                                        </AccordionDetails>
                                    </Accordion>
                                ))}
                            </CardContent>
                        </Card>}
                    </Grid>
                    <Grid size={2}>
                        <Card variant="outlined">
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 2,}}>New Training Ticket</Typography>
                                <TrainingTicketForm allLessons={data.lessons}
                                                    onSubmit={(lesson, criteria, scores) => saveTicket(trainingTickets.length, lesson, criteria, scores)}/>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid size={2}>
                        <Accordion variant="outlined" defaultExpanded>
                            <AccordionSummary expandIcon={<ExpandMore/>}>
                                <Typography variant="h6">Performance Indicator</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                {trainingSession && !agreeEditPerformanceIndicator &&
                                    <Alert severity="warning" sx={{mb: 2,}}
                                           action={
                                               <Button color="inherit" size="small"
                                                       onClick={() => setAgreeEditPerformanceIndicator(true)}>
                                                   Yes
                                               </Button>
                                           }>Performance Indicators are meant to be filled out immediately after the
                                        session. Editing it now will reset the performance indicator upon saving this
                                        session. The changes you make here will ONLY take affect IF you save this
                                        training session. Are you sure you would like to modify the performance
                                        indicator?</Alert>}
                                {trainingTickets.length === 0 &&
                                    <Typography>You must add at least one training ticket first.</Typography>}
                                {trainingTickets.length > 0 && (!trainingSession || agreeEditPerformanceIndicator) &&
                                    <TrainingSessionPerformanceIndicatorForm lessonId={trainingTickets[0].lesson.id}
                                                                             onChange={setPerformanceIndicator}/>}
                            </AccordionDetails>
                        </Accordion>
                    </Grid>
                    <Grid size={2}>
                        <Box data-color-mode={theme.palette.mode}>
                            <FormControlLabel
                                control={<Switch checked={enableMarkdown}
                                                 onChange={() => setEnableMarkdown(!enableMarkdown)}/>}
                                label="Enable Markdown Editor"/>
                            <Typography variant="subtitle1" sx={{mb: 1,}}>Additional Comments</Typography>
                            {enableMarkdown ?
                                <MarkdownEditor
                                    enableScroll={false}
                                    minHeight="200px"
                                    value={additionalNotes}
                                    onChange={(d) => setAdditionalNotes(d)}
                                />
                                :
                                <TextField
                                    multiline
                                    fullWidth
                                    sx={{minHeight: "200px"}}
                                    minRows={10}
                                    variant="outlined"
                                    value={additionalNotes}
                                    onChange={(d) => setAdditionalNotes(d.target.value)}
                                />
                            }
                        </Box>
                    </Grid>
                    <Grid size={2}>
                        <Box data-color-mode={theme.palette.mode}>
                            <Typography variant="subtitle1" sx={{mb: 1,}}>Trainer Comments</Typography>
                            {enableMarkdown ?
                                <MarkdownEditor
                                    enableScroll={false}
                                    minHeight="200px"
                                    value={trainerNotes}
                                    onChange={(d) => setTrainerNotes(d)}
                                />
                                :
                                <TextField
                                    multiline
                                    fullWidth
                                    sx={{minHeight: "200px"}}
                                    minRows={10}
                                    variant="outlined"
                                    value={trainerNotes}
                                    onChange={(d) => setTrainerNotes(d.target.value)}
                                />
                            }
                        </Box>
                    </Grid>
                    <Grid size={2}>
                        <FormSaveButton/>
                    </Grid>
                </Grid>
            </form>
        </LocalizationProvider>
    );

}
