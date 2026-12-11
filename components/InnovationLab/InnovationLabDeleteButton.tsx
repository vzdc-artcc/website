'use client';
import React from 'react';
import {deleteInnovationLabProject} from "@/actions/innovation";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function InnovationLabDeleteButton({project}: { project: { id: string, name: string, } }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Project"
                             warningMessage="This will permanently delete the project.  Click again to confirm."
                             successMessage={`'${project.name}' deleted successfully!`}
                             onDelete={() => deleteInnovationLabProject(project.id)}/>
    );
}
