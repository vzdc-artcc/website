import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {
    Card,
    CardContent,
    IconButton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from "@mui/material";
import LessonRubricCriteriaForm from "@/components/Lesson/LessonRubricCriteriaForm";
import Link from "next/link";
import {ArrowBack, Edit} from "@mui/icons-material";
import LessonCriteriaCellDeleteButton from "@/components/Lesson/LessonCriteriaCellDeleteButton";
import LessonCriteriaCellForm from "@/components/Lesson/LessonCriteriaCellForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string, criteriaId: string }> }) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {id, criteriaId} = params;

    const criteria = await prisma.lessonRubricCriteria.findUnique({
        where: {
            id: criteriaId,
        },
        include: {
            rubric: {
                select: {
                    Lesson: {
                        select: {
                            id: true,
                            identifier: true,
                            name: true,
                            rubricId: true,
                        },
                    },
                },
            },
            cells: {
                orderBy: {
                    points: 'asc',
                },
            },
        },
    });

    const lesson = criteria?.rubric.Lesson;

    if (!criteria || !lesson) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={1} sx={{
                    alignItems: "center"
                }}>
                    <Link href={`/training/lessons/${id}/edit`}>
                        <IconButton size="large">
                            <ArrowBack/>
                        </IconButton>
                    </Link>
                    <Typography variant="h5">{criteria.criteria}</Typography>
                </Stack>
                <Typography variant="subtitle2"
                            sx={{mb: 2,}}>{lesson.identifier} - {lesson.name}</Typography>
                <LessonRubricCriteriaForm lesson={lesson} criteria={criteria}/>
                <Stack direction="column" spacing={2} sx={{mt: 2,}}>
                    <Card variant="outlined">
                        <CardContent>
                            <Typography variant="h6" sx={{mb: 2,}}>Criteria Cells</Typography>
                            {criteria.cells.length === 0 &&
                                <Typography>No criteria cells found; create one below.</Typography>}
                            {criteria.cells.length > 0 && <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Description</TableCell>
                                            <TableCell>Points</TableCell>
                                            <TableCell>Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {criteria.cells.map((cell) => (
                                            <TableRow key={cell.id}>
                                                <TableCell>{cell.description}</TableCell>
                                                <TableCell>{cell.points}</TableCell>
                                                <TableCell>
                                                    <Link
                                                        href={`/training/lessons/${lesson.id}/edit/${criteria.id}/${cell.id}`}>
                                                        <IconButton size="small">
                                                            <Edit/>
                                                        </IconButton>
                                                    </Link>
                                                    <LessonCriteriaCellDeleteButton criteriaCell={cell}/>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>}
                        </CardContent>
                    </Card>
                    <Card variant="outlined">
                        <CardContent>
                            <Typography variant="h6" sx={{mb: 2,}}>New Criteria Cell</Typography>
                            <LessonCriteriaCellForm lessonId={lesson.id} criteria={criteria}/>
                        </CardContent>
                    </Card>

                </Stack>
            </CardContent>
        </Card>
    );
}