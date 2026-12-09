'use client';
import React from 'react';
import {Check} from "@mui/icons-material";
import {Tooltip} from "@mui/material";
import {approveReleaseRequest} from "@/actions/trainingAssignmentRelease";
import {toast} from "react-toastify";
import {GridActionsCellItem} from "@mui/x-data-grid";
import {useDataTableRefresh} from "@/components/DataTable/DataTable";

export default function TrainerReleaseRequestApproveButton({studentId}: { studentId: string, }) {
    const refreshTable = useDataTableRefresh();

    return (
        <Tooltip title="Approve Release Request">
            <GridActionsCellItem
                icon={<Check/>}
                label="Approve Release Request"
                onClick={async () => {
                    await approveReleaseRequest(studentId);
                    toast('Release request approved successfully!', {type: 'success'});
                    await refreshTable?.();
                }}
            />
        </Tooltip>
    );
}