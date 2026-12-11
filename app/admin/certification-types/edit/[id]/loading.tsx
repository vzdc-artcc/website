import React from 'react';
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <FormPageSkeleton title="Edit Certification Type" fields={4}/>
    );
}
