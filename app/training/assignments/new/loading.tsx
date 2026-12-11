import React from 'react';
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <FormPageSkeleton title="New Training Assignment" fields={4}/>
    );
}
