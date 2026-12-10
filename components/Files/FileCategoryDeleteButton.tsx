'use client';
import React from 'react';
import {deleteFileCategory} from "@/actions/files";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function FileCategoryDeleteButton({fileCategory}: { fileCategory: { id: string, name: string, } }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Category"
                             warningMessage="This will delete all the files in this category.  Click again to confirm."
                             successMessage={`'${fileCategory.name}' deleted successfully!`}
                             onDelete={() => deleteFileCategory(fileCategory.id)}/>
    );
}
