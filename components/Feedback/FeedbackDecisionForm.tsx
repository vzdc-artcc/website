'use client';
import React from 'react';
import {Box, Button, Divider, Stack, TextField} from "@mui/material";
import {Delete, Send} from "@mui/icons-material";
import {toast} from "react-toastify";
import {releaseFeedback, stashFeedback} from "@/actions/feedback";

export default function FeedbackDecisionForm({feedbackId, initialStaffComments}: {
    feedbackId: string,
    initialStaffComments: string | null,
}) {
    const [staffComments, setStaffComments] = React.useState(initialStaffComments || '');

    const handleRelease = async () => {
        const {errors} = await releaseFeedback(feedbackId, staffComments);
        if (errors) {
            toast(errors.map((e) => e.message).join('. '), {type: "error"});
            return;
        }
        toast("Feedback released successfully!", {type: "success"});
    }

    const handleStash = async () => {
        const {errors} = await stashFeedback(feedbackId, staffComments);
        if (errors) {
            toast(errors.map((e) => e.message).join('. '), {type: "error"});
            return;
        }
        toast("Feedback stashed successfully!", {type: "success"});
    }

    return (
        <Stack direction={{xs: 'column', md: 'row'}} spacing={2} sx={{
            alignItems: "center"
        }}>
            <Box sx={{width: '100%',}}>
                <form action={handleRelease}>
                    <Stack direction="row" spacing={1} sx={{
                        alignItems: "center"
                    }}>
                        <TextField variant="filled" rows={4} fullWidth multiline name="reason" label="Staff comments"
                                   value={staffComments}
                                   onChange={(e) => setStaffComments(e.target.value)}
                                   helperText="Staff comments are required when stashing, optional when releasing"/>
                        <Box>
                            <Button type="submit" variant="contained" size="large" color="success"
                                    startIcon={<Send/>}>Release</Button>
                        </Box>
                    </Stack>
                </form>
            </Box>
            <Divider orientation="vertical" flexItem/>
            <Box>
                <Button variant="contained" size="large" color="error" startIcon={<Delete/>}
                        onClick={handleStash}>Stash</Button>
            </Box>
        </Stack>
    );

}