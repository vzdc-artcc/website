'use client';
import React from 'react';
import {PerformanceIndicatorCriteria} from "@/generated/prisma/browser";
import {deletePerformanceIndicatorCriteria} from "@/actions/performanceIndicatorCriteria";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function PerformanceIndicatorCriteriaDeleteButton({criteria}: {
    criteria: Pick<PerformanceIndicatorCriteria, 'id' | 'name'>,
}) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Criteria"
                             warningMessage="This will delete the criteria permanently.  Click again to confirm."
                             successMessage={`'${criteria.name}' deleted successfully!`}
                             onDelete={() => deletePerformanceIndicatorCriteria(criteria.id)}/>
    );
}
