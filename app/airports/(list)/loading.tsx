import React from 'react';
import {Stack} from "@mui/material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Stack direction="column" spacing={2}>
            {Array.from({length: 3}, (_, idx) => (
                <CardSkeleton key={idx} titleVariant="h6">
                    <TableSkeleton rows={4} headers={['ICAO', 'IATA', 'Name', 'City', 'Actions']}/>
                </CardSkeleton>
            ))}
        </Stack>
    );
}
