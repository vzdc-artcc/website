'use client';
import React from 'react';
import {Lesson} from "@/generated/prisma/browser";
import {deleteLesson} from "@/actions/lesson";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function LessonDeleteButton({lesson}: { lesson: Pick<Lesson, 'id' | 'name'>, }) {
    return (
        <ConfirmDeleteButton label="Delete Lesson"
                             warningMessage={`Deleting '${lesson.name}' will remove this lesson. Click again to confirm.`}
                             successMessage={`'${lesson.name}' deleted successfully!`}
                             onDelete={() => deleteLesson(lesson.id)}/>
    );
}
