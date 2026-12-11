'use client';
import React from 'react';
import {deleteProcedure} from "@/actions/airports";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function ProcedureDeleteButton({instruction}: { instruction: { id: string, route: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete procedure '${instruction.route}'?  Click again to confirm.`}
                             successMessage={`Procedure '${instruction.route}' deleted successfully`}
                             onDelete={() => deleteProcedure(instruction.id)}/>
    );
}
