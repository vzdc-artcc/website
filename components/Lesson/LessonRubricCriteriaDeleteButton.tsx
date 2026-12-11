'use client';
import React from 'react';
import {LessonRubricCriteria} from "@/generated/prisma/browser";
import {deleteLessonRubricCriteria} from "@/actions/lessonRubricCriteria";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function LessonRubricCriteriaDeleteButton({rubricCriteria}: { rubricCriteria: Pick<LessonRubricCriteria, 'id'>, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Criteria"
                             warningMessage="Deleting this criteria will remove it from all training tickets.  Click again to confirm."
                             successMessage="Criteria deleted successfully!"
                             onDelete={() => deleteLessonRubricCriteria(rubricCriteria.id)}/>
    );
}
