import React from "react";
import {Typography} from "@mui/material";
import {getMonth} from "@/lib/date";
import {
    getMonthRangeUTC,
    getTrainingStatistics,
    isValidStatisticsMonth,
    isValidStatisticsYear
} from "@/actions/trainingStats";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import TrainingStatisticsCards from "@/components/TrainingStatistics/TrainingStatisticsCards";
import TrainingStatisticsInvalidCard from "@/components/TrainingStatistics/TrainingStatisticsInvalidCard";

export default async function Page(props: { params: Promise<{ year: string, month: string }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const numYear = parseInt(params.year);
    const numMonth = parseInt(params.month);

    if (!isValidStatisticsYear(numYear) || !isValidStatisticsMonth(numMonth)) {
        return <TrainingStatisticsInvalidCard title="Invalid Timeframe"
                                              message="Year must be after 2000 and not after this year. Month must also be within 0-11 range."/>;
    }

    const {start, end} = getMonthRangeUTC(numYear, numMonth);
    const statistics = await getTrainingStatistics(start, end);

    return (
        <TrainingStatisticsCards header={<Typography variant="h4">{getMonth(numMonth)}, {numYear} Statistics</Typography>}
                                 statistics={statistics}
                                 noLessonsText="No lesson data available for this month."/>
    );
}
