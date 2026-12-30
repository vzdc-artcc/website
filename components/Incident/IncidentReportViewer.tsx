'use client';
import React, {useState} from 'react';
import {Alert, Button, Card, CardContent, Chip, Grid, Stack, Typography} from "@mui/material";
import {Visibility} from "@mui/icons-material";
import {toast} from "react-toastify";
import {viewIncident} from "@/actions/incident";
import IncidentCloseButton from "@/components/Incident/IncidentCloseButton";

type ViewedIncident = NonNullable<Awaited<ReturnType<typeof viewIncident>>['incident']>;

// The report is only sent to the browser after the user accepts that the view is logged
export default function IncidentReportViewer({id}: { id: string, }) {
    const [incident, setIncident] = useState<ViewedIncident>();
    const [loading, setLoading] = useState(false);

    const handleView = async () => {
        setLoading(true);
        try {
            const {incident, errors} = await viewIncident(id);
            if (errors) {
                toast(errors.map((e) => e.message).join('. '), {type: 'error'});
            }
            setIncident(incident);
        } catch {
            toast('Failed to load the incident report.', {type: 'error'});
        }
        setLoading(false);
    }

    if (!incident) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h5" gutterBottom>Incident Report</Typography>
                    <Alert severity="warning" sx={{mb: 2,}}>
                        This report contains private information. If you view it, your name, CID and the time will be
                        logged.
                    </Alert>
                    <Button variant="contained" startIcon={<Visibility/>} loading={loading} loadingPosition="start"
                            onClick={handleView}>
                        View Report
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{
                    alignItems: "center"
                }}>
                    <Typography variant="h5">Incident Report</Typography>
                    <Chip label={incident.closed ? 'CLOSED' : 'OPEN'} color={incident.closed ? 'success' : 'warning'}/>
                </Stack>
                <Typography variant="subtitle2">{incident.timestamp.toUTCString()}</Typography>
                <Grid container columns={2} spacing={2} sx={{mt: 1,}}>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Reporter</Typography>
                        <Typography>{incident.reporter.firstName} {incident.reporter.lastName} ({incident.reporter.cid})</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Reporter Email</Typography>
                        <Typography>{incident.reporter.email}</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Reporter CID</Typography>
                        <Typography>{incident.reporter.cid}</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Reported Controller</Typography>
                        <Typography>{incident.reportee.firstName} {incident.reportee.lastName} ({incident.reportee.cid})</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Controller Callsign</Typography>
                        <Typography>{incident.reporteeCallsign || 'N/A'}</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Reporter Callsign</Typography>
                        <Typography>{incident.reporterCallsign || 'N/A'}</Typography>
                    </Grid>
                    <Grid size={2}>
                        <Typography variant="subtitle2">Description</Typography>
                        <Typography>{incident.reason}</Typography>
                    </Grid>
                    {!incident.closed && <Grid size={2}>
                        <IncidentCloseButton incidentId={incident.id}
                                             onClose={() => setIncident({...incident, closed: true,})}/>
                    </Grid>}
                </Grid>
            </CardContent>
        </Card>
    );
}
