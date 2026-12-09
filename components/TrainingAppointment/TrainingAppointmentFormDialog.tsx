'use client';
import React, {useState} from 'react';
import timezone from "dayjs/plugin/timezone";
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Autocomplete,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    IconButton,
    Stack,
    TextField,
    Typography
} from "@mui/material";
import {Add, Delete, Edit, ExpandMore, Save} from "@mui/icons-material";
import {DateTimePicker, LocalizationProvider} from "@mui/x-date-pickers";
import dayjs, {Dayjs} from "dayjs";
import utc from "dayjs/plugin/utc";
import {AdapterDayjs} from "@mui/x-date-pickers/AdapterDayjs";
import {Lesson} from "@/generated/prisma/browser";
import {createOrUpdateTrainingAppointment} from "@/actions/trainingAppointment";
import {toast} from "react-toastify";
import TrainingAppointmentAdditionalTrainerForm
    from "@/components/TrainingAppointment/TrainingAppointmentAdditionalTrainerForm";
import type {UserOption} from "@/lib/user";

dayjs.extend(utc);
dayjs.extend(timezone);

type AppointmentLesson = Pick<Lesson, 'id' | 'identifier' | 'name' | 'duration'>;

type AdditionalTrainer = {
    trainerId: string,
    description: string,
};

export default function TrainingAppointmentFormDialog({
                                                          timeZone,
                                                          trainingAppointment,
                                                          assignedStudentIds,
                                                          allStudents,
                                                          allTrainers,
                                                          allLessons
                                                      }: {
    timeZone: string,
    trainingAppointment?: {
        id: string,
        studentId: string,
        start: Date,
        lessonIds: string[],
        additionalTrainers: AdditionalTrainer[],
        notes?: string,
    },
    assignedStudentIds: string[],
    allStudents: UserOption[],
    allTrainers: UserOption[],
    allLessons: AppointmentLesson[],
}) {

    const [open, setOpen] = useState(false);
    const [student, setStudent] = useState(trainingAppointment?.studentId || '');
    const [start, setStart] = useState<Dayjs | null>(() => dayjs.utc(trainingAppointment?.start || new Date()).tz(timeZone).add(trainingAppointment ? 0 : 2, "hours"));
    const [lessons, setLessons] = useState<AppointmentLesson[]>(() => allLessons.filter((l) => trainingAppointment?.lessonIds.includes(l.id)));
    const [notes, setNotes] = useState(trainingAppointment?.notes || '')
    const [loading, setLoading] = useState(false);

    const [additionalTrainers, setAdditionalTrainers] = useState<AdditionalTrainer[]>(trainingAppointment?.additionalTrainers || []);

    const assignedStudents = new Set(assignedStudentIds);
    const sortedStudents = [
        ...allStudents.filter((s) => assignedStudents.has(s.id)),
        ...allStudents.filter((s) => !assignedStudents.has(s.id)),
    ];

    const handleCreate = async () => {
        setLoading(true);
        const {errors} = await createOrUpdateTrainingAppointment(student, start?.utc().toISOString() || '', lessons.map((l) => l.id), notes, additionalTrainers, trainingAppointment?.id);

        if (errors) {
            toast.error(errors.map((e) => e.message).join(', '));
            setLoading(false);
            return;
        }

        toast.success(`Training appointment ${trainingAppointment?.id ? 'updated' : 'created'} successfully`);
        setOpen(false);
        if (!trainingAppointment) {
            setStudent('');
            setStart(dayjs.utc(new Date()).tz(timeZone));
            setLessons([]);
            setNotes('');
            setAdditionalTrainers([]);
        }
        setLoading(false);
    }

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
            {!trainingAppointment && <Button variant="contained" startIcon={<Add/>} onClick={() => setOpen(true)}>
                New Appointment
            </Button>}
            {trainingAppointment && <IconButton size="small" onClick={() => setOpen(true)}>
                <Edit fontSize="small"/>
            </IconButton>}
            <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
                <DialogTitle>{trainingAppointment ? 'Edit' : 'New'} Training Appointment</DialogTitle>
                <DialogContent>
                    <Stack direction="column" spacing={2} sx={{p: 1,}}>
                        <Autocomplete
                            options={sortedStudents}
                            disabled={!!trainingAppointment}
                            groupBy={(option) =>
                                assignedStudents.has(option.id) ? 'Your Students' : 'All Students'
                            }
                            getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.cid})`}
                            value={allStudents.find((u) => u.id === student) || null}
                            onChange={(event, newValue) => {
                                setStudent(newValue ? newValue.id : '');
                            }}
                            renderInput={(params) => <TextField {...params} required label="Student"/>}
                        />
                        <DateTimePicker sx={{width: '100%',}} name="start" label="Start" value={start}
                                        disablePast ampm={false} onChange={setStart}/>
                        <Autocomplete
                            options={allLessons}
                            multiple
                            getOptionLabel={(option) => `${option.identifier} - ${option.name} (${option.duration} mins)`}
                            renderInput={(params) => <TextField {...params} required label="Lesson(s)"/>}
                            value={lessons}
                            onChange={(event, newValue) => {
                                setLessons(newValue);
                            }}
                        />
                        <TextField fullWidth variant="filled" label="Trainer only notes (optional)" value={notes}
                                   onChange={(e) => setNotes(e.target.value.toUpperCase())}/>
                        <Divider/>
                        {additionalTrainers.map((at) => (<Typography
                            key={at.trainerId}>{allTrainers.find((t) => t.id === at.trainerId)?.fullName}: {at.description}
                            <IconButton size="small" onClick={() => {
                                setAdditionalTrainers((prev) => prev.filter((t) => t.trainerId !== at.trainerId));
                                toast.success("Removed additional trainer.");
                            }}><Delete fontSize="inherit"/></IconButton></Typography>))}
                        {additionalTrainers.length > 0 && <Divider/>}
                        <Accordion>
                            <AccordionSummary expandIcon={<ExpandMore/>}>
                                <Typography>Add Additional Trainer</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <TrainingAppointmentAdditionalTrainerForm allTrainers={allTrainers}
                                                                          onSubmit={(trainerId, description) => {
                                                                              if (additionalTrainers.some((at) => at.trainerId === trainerId)) {
                                                                                  toast.error("You cannot add the same additional trainer twice.");
                                                                                  return;
                                                                              }

                                                                              setAdditionalTrainers((prev) => [...prev, {
                                                                                  trainerId,
                                                                                  description,
                                                                              }]);
                                                                              toast.success("Additional trainer added successfully!");
                                                                          }}/>
                            </AccordionDetails>
                        </Accordion>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)} color="inherit">
                        Cancel
                    </Button>
                    <Button onClick={() => handleCreate()} variant="contained"
                            startIcon={trainingAppointment ? <Save/> : <Add/>} disabled={loading}>
                        {trainingAppointment ? 'Save' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </LocalizationProvider>
    );
}
