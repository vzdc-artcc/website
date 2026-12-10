'use client';
import React, {useState} from 'react';
import {
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Tooltip
} from "@mui/material";
import {GridActionsCellItem} from "@mui/x-data-grid";
import {Check, Gavel} from "@mui/icons-material";
import {getRating} from "@/lib/vatsim";
import Link from "next/link";
import {fetchBroadcastReviewers} from "@/actions/broadcast";

type Reviewer = Awaited<ReturnType<typeof fetchBroadcastReviewers>>[number];

// the list is loaded when the dialog is opened
export default function BroadcastReviewersButton({broadcast, agreed}: {
    broadcast: { id: string, title: string, },
    agreed: boolean,
}) {

    const [open, setOpen] = useState(false);
    const [reviewers, setReviewers] = useState<Reviewer[] | null>(null);

    const handleOpen = async () => {
        setOpen(true);
        setReviewers(await fetchBroadcastReviewers(broadcast.id, agreed));
    }

    const label = agreed ? 'View Controllers Reviewed' : 'View Controllers NOT Reviewed';

    return (
        <>
            <Tooltip title={label}>
                <GridActionsCellItem
                    icon={agreed ? <Check/> : <Gavel/>}
                    label={label}
                    onClick={handleOpen}
                />
            </Tooltip>
            <Dialog open={open} onClose={() => setOpen(false)}>
                <DialogTitle>{agreed ? 'Agreed' : 'Not Agreed'} - {broadcast.title}</DialogTitle>
                <DialogContent>
                    <DialogContentText>Click on a controller to view profile in a new tab.</DialogContentText>
                    <DialogContentText gutterBottom>The following controllers have {agreed ? '' : 'not '}reviewed
                        this broadcast:</DialogContentText>
                    {!reviewers && <CircularProgress size={24}/>}
                    <ul>
                        {reviewers?.map((user) => (
                            <li key={user.id}>
                                <Link href={`/admin/controller/${user.cid}`} style={{textDecoration: 'none',}}
                                      target="_blank">
                                    <DialogContentText>{user.firstName} {user.lastName} - {getRating(user.rating)}</DialogContentText>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)} color="inherit">Close</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
