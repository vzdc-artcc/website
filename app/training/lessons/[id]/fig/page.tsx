import React, {cache} from 'react';
import {Card, CardContent, Stack, Typography} from "@mui/material";
import {Metadata} from "next";
import {notFound} from "next/navigation";
import prisma from "@/lib/db";
import LessonFigAlert from "@/components/Lesson/LessonFigAlert";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import Watermark from "@/components/Watermark/Watermark";
import {formatZuluDate} from "@/lib/date";
import {getRating} from "@/lib/vatsim";
import {getSession, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

// the title and the page both need the lesson, so it is only loaded once per request
const getLesson = cache(async (id: string) => prisma.lesson.findUnique({
    where: {
        id,
    },
    select: {
        identifier: true,
        name: true,
        fig: true,
        figMinRating: true,
    },
}));

export async function generateMetadata(props: { params: Promise<{ id: string, }> }): Promise<Metadata> {
    const session = await getSession();
    const {id} = await props.params;

    // the title is sent even when the page is not, so it needs its own check
    const lesson = session && isTrainingStaff(session.user) ? await getLesson(id) : null;

    return {
        title: lesson ? `${lesson.identifier} - ${lesson.name} FIG | vZDC` : 'Facility Instructor Guide | vZDC',
        description: 'vZDC facility instructor guide page',
    };
}

export default async function Page(props: { params: Promise<{ id: string, }> }) {
    const session = await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const lesson = await getLesson(params.id);

    if (!lesson) {
        notFound();
    }

    if (lesson.figMinRating !== null && session.user.rating < lesson.figMinRating) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h5" gutterBottom>{lesson.identifier} - {lesson.name}</Typography>
                    <Typography>You must be a(n) {getRating(lesson.figMinRating)} or higher to view this facility
                        instructor guide.</Typography>
                </CardContent>
            </Card>
        );
    }

    return (
        <Stack direction="column" spacing={2}>
            <LessonFigAlert/>
            {/* Not CidWatermark: it hides the page when the window loses focus, and trainers read the guide next to other windows */}
            <Watermark text={`${session.user.cid} ${formatZuluDate(new Date())}`}>
                <Card>
                    <CardContent>
                        <Typography variant="h5" gutterBottom>{lesson.identifier} - {lesson.name}</Typography>
                        {lesson.fig?.trim() ? <MarkdownContent>{lesson.fig}</MarkdownContent> :
                            <Typography>There is no facility instructor guide for this lesson.</Typography>}
                    </CardContent>
                </Card>
            </Watermark>
        </Stack>
    );
}
