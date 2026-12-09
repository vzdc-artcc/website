'use client';
import React from 'react';
import {LessonRubricCell} from "@/generated/prisma/browser";
import {deleteLessonCriteriaCell} from "@/actions/lessonCriteriaCell";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function LessonCriteriaCellDeleteButton({criteriaCell}: { criteriaCell: Pick<LessonRubricCell, 'id'>, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Criteria Cell"
                             warningMessage="Deleting this criteria cell will remove it from all training tickets and scores.  Click again to confirm."
                             successMessage="Cell deleted successfully!"
                             onDelete={() => deleteLessonCriteriaCell(criteriaCell.id)}/>
    );
}
