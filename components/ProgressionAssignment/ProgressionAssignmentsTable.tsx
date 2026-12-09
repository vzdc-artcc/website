'use client';
import React from 'react';
import {GridActionsCellItem, GridColDef} from "@mui/x-data-grid";
import {Chip, Tooltip} from "@mui/material";
import DataTable, {containsOnlyFilterOperator, equalsOnlyFilterOperator} from "@/components/DataTable/DataTable";
import {fetchProgressionAssignments} from "@/actions/progressionAssignment";
import ProgressionAssignmentDeleteButton from "@/components/ProgressionAssignment/ProgressionAssignmentDeleteButton";
import {Edit} from "@mui/icons-material";
import {useRouter} from "next/navigation";
import ProgressionAssignmentStatusButton from "@/components/ProgressionAssignment/ProgressionAssignmentStatusButton";
import StudentChip from "@/components/Training/StudentChip";

export default function ProgressionAssignmentsTable({allowEdit}: { allowEdit: boolean }) {

    const router = useRouter();

    const columns: GridColDef[] = [
        {
            field: 'student',
            flex: 1,
            headerName: 'Student',
            renderCell: (params) => <StudentChip student={params.row}/>,
            sortable: false,
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
        },
        {
            field: 'trainingProgression',
            flex: 1,
            headerName: 'Progression',
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
            renderCell: (params) => {
                return (
                    <Chip
                        key={params.row.trainingProgression.id}
                        label={params.row.trainingProgression.name}
                        size="small"
                    />
                )
            },
        },
        {
            field: 'actions',
            headerName: 'Actions',
            type: 'actions',
            flex: 1,
            getActions: (params) => [
                <ProgressionAssignmentStatusButton user={params.row} progression={params.row.trainingProgression}
                                                   key="status"/>,
                ...(allowEdit ? [
                    <Tooltip title="Edit" key="edit">
                        <GridActionsCellItem
                            icon={<Edit/>}
                            label="Edit"
                            onClick={() => router.push(`/training/progressions/assignments/${params.row.cid}`)}
                        />
                    </Tooltip>,
                    <ProgressionAssignmentDeleteButton user={params.row} key="delete"/>,
                ] : []),
            ],
        }
    ];

    return (
        <DataTable
            columns={columns}
            fetchData={async (pagination, sortModel, filter,) => {
                const fetchedUsers = await fetchProgressionAssignments(pagination, sortModel, filter);
                return {data: fetchedUsers[1], rowCount: fetchedUsers[0]};
            }}
        />
    );
}