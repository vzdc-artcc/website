import React from 'react';
import LessonCard from "@/components/Lesson/LessonCard";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string, }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const {id} = params;

    return (
        <LessonCard lessonId={id}/>
    );
}