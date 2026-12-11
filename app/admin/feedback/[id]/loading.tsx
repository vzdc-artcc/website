import React from 'react';
import DetailCardSkeleton from "@/components/Loading/DetailCardSkeleton";

export default function Loading() {
    return (
        <DetailCardSkeleton title="Controller Feedback" fields={6} formFields={2}/>
    );
}
