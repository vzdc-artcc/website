import React from 'react';
import DetailCardSkeleton from "@/components/Loading/DetailCardSkeleton";

export default function Loading() {
    return (
        <DetailCardSkeleton title="Incident Report" fields={6}/>
    );
}
