import React from 'react';
import {Chip, Tooltip} from "@mui/material";
import Link from "next/link";
import {ControllerStatus} from "@/generated/prisma/browser";

// visitors are shown in a different color than home controllers
export default function StudentChip({student, href}: {
    student: { cid: string, firstName: string | null, lastName: string | null, controllerStatus: ControllerStatus, },
    href?: string,
}) {
    return (
        <Tooltip title={student.controllerStatus}>
            <Link href={href || `/admin/controller/${student.cid}`} target="_blank" style={{textDecoration: 'none',}}>
                <Chip
                    label={`${student.firstName} ${student.lastName}`}
                    size="small"
                    color={student.controllerStatus === "HOME" ? 'default' : 'secondary'}
                />
            </Link>
        </Tooltip>
    );
}
