'use client';
import React, {useState} from 'react';
import {
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    List,
    ListItem,
    ListItemIcon,
    Tooltip,
    Typography
} from "@mui/material";
import {GridActionsCellItem} from "@mui/x-data-grid";
import {ArrowDownward, Done, QueryStats} from "@mui/icons-material";
import {getProgressionStatus} from "@/actions/progressionAssignment";
import type {TrainingProgressionStepStatus} from "@/lib/progression";
import {formatZuluDate} from "@/lib/date";
import Link from "next/link";
import {getLastRequiredStep} from "@/lib/training";

export default function ProgressionAssignmentStatusButton({user, progression,}: {
    user: { id: string, cid: string, firstName: string, lastName: string, },
    progression: { name: string, },
}) {

    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState<TrainingProgressionStepStatus[]>();

    const handleOpen = () => {
        setOpen(true);
        if (!status) {
            getProgressionStatus(user.id).then(setStatus);
        }
    }

    const lastRequiredStep = getLastRequiredStep(status?.map((step) => step.step) || []);

    return (
        <>
            <Tooltip title="View Status">
                <GridActionsCellItem
                    icon={<QueryStats/>}
                    label="View Status"
                    onClick={handleOpen}
                />
            </Tooltip>
            <Dialog open={open} onClose={() => setOpen(false)}>
                <DialogTitle>{user.firstName} {user.lastName} ({user.cid})</DialogTitle>
                <DialogContent>
                    <DialogContentText gutterBottom>
                        Progression: {progression.name}
                    </DialogContentText>
                    {!status && <CircularProgress/>}
                    <List>
                        {status?.map((step) => (
                            <ListItem key={step.step.id}>
                                <ListItemIcon>
                                    {lastRequiredStep?.id == step.step.id ? <Done/> : <ArrowDownward/>}
                                </ListItemIcon>
                                <Link
                                    href={step.trainingSession ? `/training/sessions/${step.trainingSession.id}` : ''}>
                                    <Chip
                                        label={`${step.step.optional ? '(O)' : ''} ${step.lesson.identifier}`}
                                        size="small"
                                        color={step.passed ? 'success' : step.trainingTicket ? 'error' : 'default'}
                                        style={{margin: '2px'}}
                                    />
                                </Link>
                                {step.trainingSession && <Typography
                                    sx={{ml: 1,}}>Attempted {formatZuluDate(step.trainingSession.start)}</Typography>}
                            </ListItem>
                        ))}
                    </List>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)} color="inherit">Close</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
