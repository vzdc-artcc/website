'use client';
import React from 'react';
import {LessonRosterChange} from "@/generated/prisma/browser";
import {deleteLessonRosterChange} from "@/actions/lessonRosterChange";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function RosterChangeDeleteButton({rosterChange}: { rosterChange: Pick<LessonRosterChange, 'id'>, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Roster Change"
                             warningMessage="Are you sure you want to delete this roster change?  Click again to confirm."
                             successMessage="Roster change deleted successfully!"
                             onDelete={() => deleteLessonRosterChange(rosterChange.id)}/>
    );
}
