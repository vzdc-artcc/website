import React from 'react';
import FormPageSkeleton from "@/components/Loading/FormPageSkeleton";

export default function Loading() {
    return (
        <FormPageSkeleton title="Edit Innovation Lab Project" fields={5}/>
    );
}
