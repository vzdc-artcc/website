import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import {Metadata} from "next";
import {notFound} from "next/navigation";
import prisma from "@/lib/db";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import Watermark from "@/components/Watermark/Watermark";
import {formatZuluDate} from "@/lib/date";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export const metadata: Metadata = {
    title: 'Facility Instructor Guide | vZDC',
    description: 'vZDC facility instructor guide page',
};

export default async function Page(props: { params: Promise<{ id: string, }> }) {
    const session = await verifyPagePermission(isTrainingStaff);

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

    // Not CidWatermark: it hides the page when the window loses focus, and trainers read the guide next to other windows
    return (
        <Watermark text={`${session.user.cid} ${formatZuluDate(new Date())}`}>
            <Card>
                <CardContent>
                    <Typography variant="h5" gutterBottom>{lesson.identifier} - {lesson.name}</Typography>
                    {lesson.fig?.trim() ? <MarkdownContent>{lesson.fig}</MarkdownContent> :
                        <Typography>There is no facility instructor guide for this lesson.</Typography>}
                </CardContent>
            </Card>
        </Watermark>
    );
}
