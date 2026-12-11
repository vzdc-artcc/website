import React from 'react';
import DetailCardSkeleton from "@/components/Loading/DetailCardSkeleton";

export default function Loading() {
    return (
        <DetailCardSkeleton title="Leave of Absence" fields={3} formFields={1}/>
    );
}
