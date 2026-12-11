import React from 'react';
import DetailCardSkeleton from "@/components/Loading/DetailCardSkeleton";

export default function Loading() {
    return (
        <DetailCardSkeleton fields={8} formFields={1}/>
    );
}
