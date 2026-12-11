'use client';
import React from 'react';
import {deleteCategory} from "@/actions/discordConfig";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function CategoryDeleteButton({category}: { category: { id: string, name: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete '${category.name}'?  Click again to confirm.`}
                             successMessage={`Category: '${category.name}' deleted successfully!`}
                             onDelete={() => deleteCategory(category.id)}/>
    );
}
