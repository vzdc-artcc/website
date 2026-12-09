import React from 'react';
import {Card, CardContent, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import LessonCriteriaCellForm from "@/components/Lesson/LessonCriteriaCellForm";
import Link from "next/link";
import {ArrowBack} from "@mui/icons-material";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(
    props: { params: Promise<{ id: string, criteriaId: string, cellId: string }> }
) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {cellId, criteriaId} = params;

    const cell = await prisma.lessonRubricCell.findUnique({
        where: {
            id: cellId,
            criteriaId,
        },
        include: {
            criteria: {
                select: {
                    id: true,
                    criteria: true,
                    maxPoints: true,
                    rubric: {
                        select: {
                            Lesson: {
                                select: {
                                    id: true,
                                    identifier: true,
                                },
                            },
                        },
                    },
                },
            },
        },
    });

    const lesson = cell?.criteria.rubric.Lesson;

    if (!cell || !lesson) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{
                    alignItems: "center"
                }}>
                    <Link href={`/training/lessons/${lesson.id}/edit/${cell.criteria.id}/`}
                          style={{color: 'inherit',}}>
                        <Tooltip title="Go Back">
                            <IconButton color="inherit">
                                <ArrowBack fontSize="large"/>
                            </IconButton>
                        </Tooltip>
                    </Link>
                    <Typography
                        variant="h5">{cell.criteria.criteria} ({lesson.identifier})</Typography>
                </Stack>
                <Typography variant="subtitle2" sx={{mb: 2,}}>{cell.points} points</Typography>
                <LessonCriteriaCellForm lessonId={lesson.id} criteria={cell.criteria} cell={cell}/>
            </CardContent>
        </Card>
    );
}
