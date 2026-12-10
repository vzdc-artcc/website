import React from 'react';
import {Feedback} from "@/generated/prisma/browser";
import {Card, CardContent, Chip, Grid, Rating, Stack, Typography} from "@mui/material";
import FeedbackDecisionForm from "@/components/Feedback/FeedbackDecisionForm";
import {getStatusColor} from "@/lib/status";

type FeedbackUser = { cid: string, firstName: string | null, lastName: string | null, };

export default function FeedbackCard({feedback, admin}: {
    feedback: Feedback & { controller: FeedbackUser, pilot?: FeedbackUser & { email: string | null, }, },
    admin?: boolean,
}) {

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{
                    alignItems: "center"
                }}>
                    <Typography variant="h5">Controller Feedback</Typography>
                    {admin && <Chip label={feedback.status} color={getStatusColor(feedback.status)}/>}
                </Stack>
                <Typography
                    variant="subtitle2">{feedback.controller.firstName} {feedback.controller.lastName} ({feedback.controller.cid})</Typography>
                <Typography variant="subtitle2">{feedback.submittedAt.toUTCString()}</Typography>
                <Grid container spacing={2} columns={2} sx={{mt: 2, mb: 4,}}>
                    {admin && (
                        <>
                            <Grid
                                size={{
                                    xs: 2,
                                    md: 1
                                }}>
                                <Typography variant="subtitle2">Pilot Name</Typography>
                                <Typography
                                    variant="body2">{feedback.pilot?.firstName} {feedback.pilot?.lastName}</Typography>
                            </Grid>
                            <Grid
                                size={{
                                    xs: 2,
                                    md: 1
                                }}>
                                <Typography variant="subtitle2">Pilot CID</Typography>
                                <Typography variant="body2">{feedback.pilot?.cid}</Typography>
                            </Grid>
                            <Grid
                                size={{
                                    xs: 2,
                                    md: 1
                                }}>
                                <Typography variant="subtitle2">Pilot Email</Typography>
                                <Typography variant="body2">{feedback.pilot?.email}</Typography>
                            </Grid>
                        </>
                    )}
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Pilot Callsign</Typography>
                        <Typography variant="body2">{feedback.pilotCallsign}</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Position Staffed</Typography>
                        <Typography variant="body2">{feedback.controllerPosition}</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Rating</Typography>
                        <Rating readOnly value={feedback.rating}/>
                    </Grid>
                    <Grid size={2}>
                        <Typography variant="subtitle2">Additional Comments</Typography>
                        <Typography variant="body2">{feedback.comments}</Typography>
                    </Grid>
                    {feedback.status !== "PENDING" && <Grid size={2}>
                        <Typography variant="subtitle2">Staff Comments</Typography>
                        <Typography variant="body2">{feedback.staffComments || 'N/A'}</Typography>
                    </Grid>}
                </Grid>
                {admin && <FeedbackDecisionForm feedbackId={feedback.id} initialStaffComments={feedback.staffComments}/>}
            </CardContent>
        </Card>
    );
}