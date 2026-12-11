import React from 'react';
import {Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow} from "@mui/material";

export default function TableSkeleton({rows = 5, columns = 4, headers,}: {
    rows?: number,
    columns?: number,
    headers?: string[],
}) {
    const columnCount = headers?.length || columns;

    return (
        <TableContainer>
            <Table size="small">
                <TableHead>
                    <TableRow>
                        {Array.from({length: columnCount}, (_, idx) => (
                            <TableCell key={idx}>{headers?.[idx] || <Skeleton/>}</TableCell>
                        ))}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {Array.from({length: rows}, (_, row) => (
                        <TableRow key={row}>
                            {Array.from({length: columnCount}, (_, idx) => (
                                <TableCell key={idx}><Skeleton/></TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    );
}
