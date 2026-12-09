import React from 'react';
import prisma from "@/lib/db";
import {getMonth} from "@/lib/date";
import {Typography} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import {notFound} from "next/navigation";
import {
    getMonthRangeUTC,
    getTrainingStatistics,
    getYearRangeUTC,
    isValidStatisticsMonth,
    isValidStatisticsYear
} from "@/actions/trainingStats";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import TrainingStatisticsCards from "@/components/TrainingStatistics/TrainingStatisticsCards";
import TrainingStatisticsInvalidCard from "@/components/TrainingStatistics/TrainingStatisticsInvalidCard";
import {getDisplayName} from "@/lib/training";

export default async function Page(props: { params: Promise<{ year: string, month: string, cid: string }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const {month, cid} = params;

    const numYear = parseInt(params.year);
    const allMonths = month === '-';
    const numMonth = parseInt(month);

    if (!isValidStatisticsYear(numYear)) {
        return <TrainingStatisticsInvalidCard title="Invalid Year"
                                              message="Year must be after 2000 and not after this year."/>;
    }

    if (!allMonths && !isValidStatisticsMonth(numMonth)) {
        return <TrainingStatisticsInvalidCard title="Invalid Month"
                                              message="Month must be within 0-11 range or '-' for all months."/>;
    }

    const trainer = await prisma.user.findUnique({
        where: {cid},
        select: {
            id: true,
            firstName: true,
            lastName: true,
            preferredName: true,
            cid: true,
            rating: true,
        },
    });

    if (!trainer) {
        notFound();
    }

    const {start, end} = allMonths ? getYearRangeUTC(numYear) : getMonthRangeUTC(numYear, numMonth);
    const statistics = await getTrainingStatistics(start, end, trainer.id);

    return (
        <TrainingStatisticsCards header={
            <>
                <Typography variant="h5">{getDisplayName(trainer)}</Typography>
                <Typography variant="body2">{trainer.preferredName && `${trainer.firstName} ${trainer.lastName}`}</Typography>
                <Typography>{getRating(trainer.rating)} • {trainer.cid}</Typography>
                <Typography>{allMonths ? `${numYear} Yearly Training Statistics` : `${getMonth(numMonth)}, ${numYear} Statistics`}</Typography>
            </>
        } statistics={statistics} showMonthlySessions={allMonths}
                                 noLessonsText={`No lesson data available for this instructor in this ${allMonths ? 'year' : 'month'}.`}/>
    );
}
