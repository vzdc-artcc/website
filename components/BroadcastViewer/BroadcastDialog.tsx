'use client';
import React, {useState} from 'react';
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Stack,
    Typography
} from "@mui/material";
import {updateBroadcastsStatus} from "@/actions/broadcastViewer";
import {Check, ExpandMore} from "@mui/icons-material";
import {usePathname} from "next/navigation";
import {toast} from "react-toastify";

export type ViewerBroadcast = {
    id: string,
    title: string,
    seen: boolean,
    content: React.ReactNode,
};

export default function BroadcastDialog({broadcasts}: { broadcasts: ViewerBroadcast[], }) {

    const pathname = usePathname();
    // closing only hides the dialog on this page, like before. the broadcasts are refreshed once the choice is saved.
    const [closedOn, setClosedOn] = useState<string | null>(null);
    const [confirmAction, setConfirmAction] = useState<null | 'later' | 'reviewed'>(null);

    // broadcasts saved for later are shown again on the profile pages
    const shownBroadcasts = broadcasts.filter((b) => !b.seen || pathname.startsWith("/profile"));
    const open = closedOn !== pathname && !pathname.startsWith("/publications");

    const handleClose = () => {
        setConfirmAction('later');
    }

    const handleAgree = () => {
        setConfirmAction('reviewed');
    }

    const handleConfirm = async () => {
        const agreed = confirmAction === 'reviewed';
        setConfirmAction(null);
        setClosedOn(pathname);
        try {
            await updateBroadcastsStatus(shownBroadcasts.map((b) => b.id), agreed);
        } catch {
            toast('Something went wrong while saving the broadcasts.  Please try again.', {type: 'error'});
            setClosedOn(null);
        }
    }

    const handleCancelConfirm = () => {
        setConfirmAction(null);
    }

    if (shownBroadcasts.length === 0) {
        return null;
    }

    return (
        <>
            <Dialog open={open} fullScreen>
                <DialogTitle>{shownBroadcasts.length > 1 ? 'New Facility Broadcasts' : shownBroadcasts[0].title}</DialogTitle>
                <DialogContent>
                    <Alert severity="info">Reviewing facility broadcasts is a <b>requirement</b> to maintain currency
                        and is actively tracked.</Alert>
                    {shownBroadcasts.length === 1 && shownBroadcasts[0].content}
                    {shownBroadcasts.length > 1 && shownBroadcasts.map((broadcast) => (
                        <Accordion key={broadcast.id}>
                            <AccordionSummary expandIcon={<ExpandMore/>}>
                                <Typography>{broadcast.title}</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                {broadcast.content}
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} color="inherit">Save for Later</Button>
                    <Button onClick={handleAgree} variant="contained" startIcon={<Check/>}>Reviewed</Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={confirmAction !== null}
                onClose={handleCancelConfirm}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>{confirmAction === 'later' ? 'Save for later?' : 'Mark as reviewed?'}</DialogTitle>
                <DialogContent>
                    <DialogContentText gutterBottom>
                        {confirmAction === 'later'
                            ? 'This will mark the broadcasts as seen for your account, but not reviewed. You will be able to see this broadcast along with others in your profile. Continue?'
                            : 'By clicking "Reviewed", you agree that you have fully reviewed and understood the contents of the broadcast(s).  This cannot be undone.'
                        }
                    </DialogContentText>
                    <Stack direction="column" spacing={2}>
                        {confirmAction === "later" && <Alert severity="warning">
                            Fully reviewing all broadcasts is required for quarterly facility
                            currency. Saving for later <b>does not satisfy this requirement</b>.
                        </Alert>}
                        {confirmAction === "reviewed" && <Alert severity="error">
                            <b>Not fully viewing a facility broadcast is against the GOAP.</b> Mark the broadcast as
                            saved for later if you do not want to view it now.
                        </Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCancelConfirm} color="inherit">Cancel</Button>
                    <Button onClick={handleConfirm} variant="contained" startIcon={<Check/>}>Confirm</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}