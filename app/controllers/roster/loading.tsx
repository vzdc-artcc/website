import React from 'react';
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <TableSkeleton rows={15} columns={8}/>
    );
}
