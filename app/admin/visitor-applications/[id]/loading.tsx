import React from 'react';
import DetailCardSkeleton from "@/components/Loading/DetailCardSkeleton";

export default function Loading() {
    return (
        <DetailCardSkeleton title="Visitor Application" fields={6} formFields={1}/>
    );
}
