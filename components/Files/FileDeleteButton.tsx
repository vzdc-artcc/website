'use client';
import React from 'react';
import {deleteFile} from "@/actions/files";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function FileDeleteButton({file}: { file: { id: string, name: string, } }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete File"
                             warningMessage="This action is permanent.  Click again to confirm."
                             successMessage={`'${file.name}' deleted successfully!`}
                             onDelete={() => deleteFile(file.id)}/>
    );
}
