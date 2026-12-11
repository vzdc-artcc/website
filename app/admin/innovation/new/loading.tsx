import React from 'react';
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <FormPageSkeleton title="New Innovation Lab Project" fields={5}/>
    );
}
