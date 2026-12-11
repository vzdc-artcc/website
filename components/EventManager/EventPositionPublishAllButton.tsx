'use client';
import {setAllEventPositionsPublished} from "@/actions/eventPosition";
import {Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle} from "@mui/material";
import {useState} from "react";
import {toast} from "react-toastify";

type PublishProblem = {
    name: string;
    errors: string[];
}

// the server checks every position before publishing any of them
export default function EventPositionPublishAllButton({event, positions,}: {
    event: { id: string, archived: Date | null, },
    positions: { published: boolean, }[],
}) {

    const [errorDialogOpen, setErrorDialogOpen] = useState(false);
    const [problems, setProblems] = useState<PublishProblem[]>([]);
    const [loading, setLoading] = useState(false);

    const allPublished = positions.length > 0 && positions.every((position) => position.published);

    const handleClick = async () => {
        setLoading(true);
        const result = await setAllEventPositionsPublished(event.id, !allPublished);
        setLoading(false);

        if (result.problems) {
            setProblems(result.problems);
            setErrorDialogOpen(true);
            return;
        }

        toast.success(`All positions ${allPublished ? 'unpublished' : 'published'} successfully!`);
    }

    return (
        <>
            <Button variant={allPublished ? 'outlined' : 'contained'} color={allPublished ? 'error' : 'success'}
                    disabled={!!event.archived || positions.length === 0 || loading}
                    onClick={handleClick}>{allPublished ? 'Unp' : 'P'}ublish All</Button>
            <Dialog open={errorDialogOpen} onClose={() => setErrorDialogOpen(false)}>
                <DialogTitle>Could Not Auto-Publish</DialogTitle>
                <DialogContent>
                    <ul>
                        {problems.map((problem, index) => (
                            <li key={index}>
                                <DialogContentText>{problem.name}</DialogContentText>
                                <ul>
                                    {problem.errors.map((error, errorIndex) => (
                                        <li key={errorIndex}><DialogContentText>{error}</DialogContentText></li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                    <DialogContentText>Fix these conflicts and try again.</DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setErrorDialogOpen(false)} variant="contained" size="small">Ok</Button>
                </DialogActions>
            </Dialog>
        </>
    )
}
