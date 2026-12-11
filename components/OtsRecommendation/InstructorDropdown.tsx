'use client';
import React from 'react';
import {Autocomplete, TextField} from "@mui/material";
import {assignOts} from "@/actions/ots";
import type {UserOption} from "@/lib/user";
import {toast} from "react-toastify";

export default function InstructorDropdown({recId, allInstructors, assignedInstructorId,}: {
    recId: string,
    allInstructors: UserOption[],
    assignedInstructorId?: string | null
}) {

    const [selectedInstructor, setSelectedInstructor] = React.useState(() => allInstructors.find(i => i.id === assignedInstructorId) || null);


    return (
        <Autocomplete
            size="small"
            options={allInstructors}
            getOptionLabel={(i) => `${i.operatingInitials} - ${i.fullName}`}
            value={selectedInstructor}
            fullWidth
            onChange={(_, newValue) => {
                setSelectedInstructor(newValue);
                assignOts(recId, newValue?.id).then(() => toast.success('Instructor assignment updated successfully!')).catch(() => toast.error('Failed to update instructor assignment.'));
            }}
            renderInput={(params) => <TextField {...params} label={selectedInstructor ? 'ASSIGNED TO' : 'ASSIGN'}
                                                variant="outlined"/>}
        />
    );
}