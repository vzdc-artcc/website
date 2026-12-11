import React from 'react';
import TrainingStatisticsCardsSkeleton from "@/components/TrainingStatistics/TrainingStatisticsCardsSkeleton";

export default function Loading() {
    return (
        <TrainingStatisticsCardsSkeleton showMonthlySessions/>
    );
}
