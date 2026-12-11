'use client';
import React from 'react';
import {PerformanceIndicatorCriteriaCategory} from "@/generated/prisma/browser";
import {deletePerformanceIndicatorCategory} from "@/actions/performanceIndicatorCategory";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function PerformanceIndicatorCategoryDeleteButton({category}: {
    category: Pick<PerformanceIndicatorCriteriaCategory, 'id' | 'name'>,
}) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Category"
                             warningMessage="This will delete all the entries in it.  Click again to confirm."
                             successMessage={`'${category.name}' deleted successfully!`}
                             onDelete={() => deletePerformanceIndicatorCategory(category.id)}/>
    );
}
