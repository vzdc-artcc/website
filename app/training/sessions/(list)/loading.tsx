import React from 'react';
import DataTablePageSkeleton from "@/components/Loading/DataTablePageSkeleton";

export default function Loading() {
    return (
        <DataTablePageSkeleton title="Training Sessions" action card={false}/>
    );
}
