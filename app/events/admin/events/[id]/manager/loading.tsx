import React from 'react';
import {Skeleton, Stack} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import DataTablePageSkeleton from "@/components/Loading/DataTablePageSkeleton";

const accordions = ['Preset Positions', 'OPS Plan', 'TMIs', 'OPS Plan Free Text', 'OPS Plan Files', 'Sector Splits', 'Manually Assign Controller'];

export default function Loading() {
    return (
        <Stack spacing={2}>
            <CardSkeleton height={160}/>
            {accordions.map((title) => <Skeleton key={title} variant="rounded" height={64}/>)}
            <DataTablePageSkeleton title="Controller Positions" action/>
            <Skeleton variant="rounded" height={64}/>
        </Stack>
    );
}
