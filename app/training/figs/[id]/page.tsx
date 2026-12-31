import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import {notFound} from "next/navigation";
import prisma from "@/lib/db";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string, }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const lesson = await prisma.lesson.findUnique({
        where: {
            id: params.id,
        },
        select: {
            identifier: true,
            name: true,
            fig: true,
        },
    });

    if (!lesson) {
        notFound();
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>{lesson.identifier} - {lesson.name}</Typography>
                {lesson.fig?.trim() ? <MarkdownContent>{lesson.fig}</MarkdownContent> :
                    <Typography>There is no facility instructor guide for this lesson.</Typography>}
            </CardContent>
        </Card>
    );
}
