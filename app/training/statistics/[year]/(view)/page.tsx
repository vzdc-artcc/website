import React from 'react';
import {Typography} from "@mui/material";
import {getTrainingStatistics} from "@/actions/trainingStats";
import {getYearRangeUTC, isValidStatisticsYear} from "@/lib/date";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import TrainingStatisticsCards from "@/components/TrainingStatistics/TrainingStatisticsCards";
import TrainingStatisticsInvalidCard from "@/components/TrainingStatistics/TrainingStatisticsInvalidCard";

export default async function Page(props: { params: Promise<{ year: string }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const numYear = parseInt(params.year);

    if (!isValidStatisticsYear(numYear)) {
        return <TrainingStatisticsInvalidCard title="Invalid Year"
                                              message="Year must be after 2000 and not after this year"/>;
    }

    const {start, end} = getYearRangeUTC(numYear);
    const statistics = await getTrainingStatistics(start, end);

    return (
        <TrainingStatisticsCards header={<Typography variant="h4">Training Statistics</Typography>}
                                 statistics={statistics} showMonthlySessions
                                 noLessonsText="No lesson data available for this year."/>
    );
}
