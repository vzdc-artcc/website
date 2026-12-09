'use client';
import React, {useEffect, useState} from 'react';
import {TrainingSessionIndicatorWithAll} from "@/components/TrainingSession/TrainingSessionForm";
import {PerformanceIndicatorMarker, TrainingSessionPerformanceIndicatorCriteria} from "@/generated/prisma/browser";
import {getData} from "@/actions/trainingSessionPerformanceIndicator";
import {
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    IconButton,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Tooltip,
    Typography
} from "@mui/material";
import {AddComment, Edit} from "@mui/icons-material";

export default function TrainingSessionPerformanceIndicatorForm({lessonId, onChange}: {
    lessonId: string,
    onChange: (data?: TrainingSessionIndicatorWithAll) => void
}) {

    const [data, setData] = useState<TrainingSessionIndicatorWithAll>();
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [comment, setComment] = useState('');
    const [openCriteria, setOpenCriteria] = useState<TrainingSessionPerformanceIndicatorCriteria>();

    const update = (newData?: TrainingSessionIndicatorWithAll) => {
        setData(newData);
        onChange(newData);
    }

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        getData(lessonId).then((newData) => {
            if (cancelled) return;
            update(newData ? {
                id: newData.id,
                sessionId: '',
                categories: newData.template.categories.map((category) => ({
                    id: category.id,
                    name: category.name,
                    order: category.order,
                    sessionId: '',
                    criteria: category.criteria.map((criterion) => ({
                        id: criterion.id,
                        order: criterion.order,
                        comments: null,
                        marker: null,
                        categoryId: '',
                        name: criterion.name,
                    })),
                })),
            } : undefined);
            setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [lessonId]);

    const updateCriterion = (criterionId: string, changes: Partial<TrainingSessionPerformanceIndicatorCriteria>) => {
        if (!data) return;
        update({
            ...data,
            categories: data.categories.map((category) => ({
                ...category,
                criteria: category.criteria.map((c) => c.id === criterionId ? {...c, ...changes} : c),
            })),
        });
    }

    const toggleMarker = (criterion: TrainingSessionPerformanceIndicatorCriteria, marker: PerformanceIndicatorMarker) => {
        updateCriterion(criterion.id, {marker: criterion.marker === marker ? null : marker});
    }

    const openDialog = (c: TrainingSessionPerformanceIndicatorCriteria) => {
        setOpenCriteria(c);
        setComment(c.comments || '');
        setDialogOpen(true);
    }

    const saveComment = () => {
        if (openCriteria) {
            updateCriterion(openCriteria.id, {comments: comment});
        }
        setDialogOpen(false);
    }

    if (loading) return <CircularProgress/>;

    if (!data) return <Typography>There are no performance indicators configured for this lesson.</Typography>;

    return (
        <>
            <TableContainer>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Category</TableCell>
                            <TableCell>Criteria</TableCell>
                            <TableCell sx={{textAlign: 'center',}}>Observed</TableCell>
                            <TableCell sx={{textAlign: 'center',}}>Not Observed</TableCell>
                            <TableCell sx={{textAlign: 'center',}}>Comment</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {data.categories.map((category) => {
                            const {criteria} = category;

                            return criteria.map((criterion, index) => (
                                <TableRow key={criterion.id}>
                                    {index === 0 && <TableCell rowSpan={criteria.length}>{category.name}</TableCell>}
                                    <TableCell sx={{height: 40,}}>{criterion.name}</TableCell>
                                    <TableCell sx={{
                                        border: 1,
                                        cursor: 'pointer',
                                        background: criterion.marker === 'OBSERVED' ? 'rgba(69,129,255,0.44)' : 'inherit',
                                    }} onClick={() => toggleMarker(criterion, 'OBSERVED')}></TableCell>
                                    <TableCell sx={{
                                        border: 1,
                                        cursor: 'pointer',
                                        background: criterion.marker === 'NOT_OBSERVED' ? 'rgba(200,0,255,0.2)' : 'inherit',
                                    }} onClick={() => toggleMarker(criterion, 'NOT_OBSERVED')}></TableCell>
                                    <TableCell sx={{
                                        border: 1,
                                    }}>
                                        <Box
                                            sx={{textAlign: 'center',}}>
                                            <Tooltip title={criterion.comments || ''}>
                                                <IconButton size="small" onClick={() => openDialog(criterion)}>
                                                    {criterion.comments ? <Edit fontSize="small"/> :
                                                        <AddComment fontSize="small"/>}
                                                </IconButton>
                                            </Tooltip>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ));
                        })}
                    </TableBody>
                </Table>
            </TableContainer>
            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
                <DialogTitle>Add comment</DialogTitle>
                <DialogContent>
                    <DialogContentText>{openCriteria?.name}</DialogContentText>
                    <TextField sx={{my: 2,}} multiline rows={3} fullWidth variant="filled" label="Comment"
                               name="comment" value={comment} onChange={(e) => setComment(e.target.value)}/>
                </DialogContent>
                <DialogActions>
                    <Button color="inherit" onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={saveComment}>Save</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}