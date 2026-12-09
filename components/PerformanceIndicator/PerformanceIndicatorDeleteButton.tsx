'use client';
import React from 'react';
import {PerformanceIndicatorTemplate} from "@/generated/prisma/browser";
import {deletePerformanceIndicator} from "@/actions/performanceIndicator";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function PerformanceIndicatorDeleteButton({performanceIndicator}: {
    performanceIndicator: Pick<PerformanceIndicatorTemplate, 'id' | 'name'>,
}) {
    return (
        <ConfirmDeleteButton label="Delete Performance Indicator"
                             warningMessage="Deleting this performance indicator will remove all categories and criteria associated with it.  It will also remove it from any lessons and training sessions created in the future.  Click again to confirm."
                             successMessage={`Performance Indicator '${performanceIndicator.name}' deleted successfully!`}
                             onDelete={() => deletePerformanceIndicator(performanceIndicator.id)}/>
    );
}
