'use client';
import React from 'react';
import DataTable, {containsOnlyFilterOperator, equalsOnlyFilterOperator} from "@/components/DataTable/DataTable";
import {GridActionsCellItem, GridColDef} from "@mui/x-data-grid";
import {Chip, Stack, Tooltip} from "@mui/material";
import {createDiscordTrainingChannel, fetchTrainingAssignments} from "@/actions/trainingAssignment";
import {Chat, Visibility} from "@mui/icons-material";
import TrainingAssignmentDeleteButton from "@/components/TrainingAssignment/TrainingAssignmentDeleteButton";
import {useRouter} from "next/navigation";
import {getRating} from "@/lib/vatsim";
import Link from "next/link";
import {formatTimezoneDate, formatZuluDate, getTimeAgo, getTimeIn} from "@/lib/date";
import {toast} from "react-toastify";
import {getLastSessionColor} from "@/lib/training";

type TrainerChip = { id: string, cid: string, firstName: string, lastName: string, rating: number, };

export default function TrainingAssignmentTable({manageMode, timezone}: { manageMode: boolean, timezone: string }) {

    const router = useRouter();

    const columns: GridColDef[] = [
        {
            field: 'student',
            flex: 1,
            headerName: 'Student',
            renderCell: (params) => {
                const color = params.row.student.controllerStatus === "HOME" ? 'default' : 'secondary';

                return (
                    <Tooltip title={`${params.row.student.controllerStatus}`}>
                        <Link href={`/training/controller/${params.row.student.cid}`} target="_blank"
                                              style={{textDecoration: 'none',}}>
                            <Chip
                                key={params.row.student.id}
                                label={`${params.row.student.firstName} ${params.row.student.lastName}`}
                                size="small"
                                color={color}
                            />
                        </Link>
                    </Tooltip>
                )
            },
            sortable: false,
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
        },
         {
            field: 'rating',
            flex: 1,
            headerName: 'Rating',
            renderCell: (params) => getRating(params.row.student.rating),
            filterable: false,
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
        },
       {
            field: 'lastSessionDate',
            flex: 1,
            headerName: 'Last Session Date',
            renderCell: (params) => {
                const lastSession = params.row.student.trainingSessions[0];
                if (!lastSession) {
                    return 'N/A';
                }

                return (
                    <Tooltip title={formatZuluDate(lastSession.start)}>
                        <Chip
                            label={getTimeAgo(lastSession.start)}
                            size="small"
                            color={getLastSessionColor(lastSession.start)}
                        />
                    </Tooltip>
                );
            },
            filterable: false,
            sortable: false,
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
        },
        {
            field: 'lastSession',
            flex: 1,
            headerName: 'Last Session',
            renderCell: (params) => params.row.student.trainingSessions[0]?.tickets.map((ticket: {
                id: string,
                lesson: { identifier: string, },
                passed: boolean,
            }) => {
                const color = ticket.passed ? 'success' : 'error';
                return (
                    <Chip
                        key={ticket.id}
                        label={ticket.lesson.identifier}
                        size="small"
                        color={color}
                        style={{margin: '2px'}}
                    />
                );
            }) || 'N/A',
            filterable: false,
            sortable: false,
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
        },
        {
            field: 'appointment',
            flex: 1,
            headerName: 'Future Session',
            filterable: false,
            sortable: false,
            renderCell: (params) => {
                const appointment = params.row.student.trainingAppointmentStudent[0];
                if (!appointment) {
                    return '';
                }

                return (
                    <Tooltip
                        title={`${formatTimezoneDate(appointment.start, timezone)} with ${appointment.trainer.fullName}: ${appointment.lessons.map((l: { identifier: string, }) => l.identifier).join(', ')}`}>
                        <Link
                            href={`/training/appointments?sortField=start&sortDirection=asc&filterField=student&filterValue=${params.row.student.cid}&filterOperator=equals`}>
                            <Chip
                                label={getTimeIn(appointment.start)}
                                size="small"
                                color="info"
                            />
                        </Link>
                    </Tooltip>
                );
            },
        },
        {
            field: 'primaryTrainer',
            headerName: 'Primary Trainer',
            renderCell: (params) => <Link href={`/training/controller/${params.row.primaryTrainer.cid}`}
                                          target="_blank">
                <Chip
                    label={`${params.row.primaryTrainer.firstName} ${params.row.primaryTrainer.lastName} - ${getRating(params.row.primaryTrainer.rating)}`}
                    size="small"/>
            </Link>,
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
            sortable: false,
            flex: 1
        },
        {
            field: 'otherTrainers',
            headerName: 'Other Trainers',
            renderCell: (params) => (
                <Stack direction="row" spacing={1}>
                    {params.row.otherTrainers.map((trainer: TrainerChip) => (
                        <Link key={trainer.id} href={`/training/controller/${trainer.cid}`} target="_blank">
                            <Chip label={`${trainer.firstName} ${trainer.lastName} - ${getRating(trainer.rating)}`}
                                  size="small"/>
                        </Link>
                    ))}
                </Stack>
            ),
            filterOperators: [...equalsOnlyFilterOperator, ...containsOnlyFilterOperator],
            sortable: false,
            flex: 1
        },
        {
            field: 'actions',
            headerName: 'Actions',
            type: 'actions',
            getActions: (params) => [
                <GridActionsCellItem
                    key="view"
                    icon={<Visibility/>}
                    label="View/Edit Assignment"
                    onClick={() => router.push(`/training/assignments/${params.row.id}`)}
                />,
                ...(manageMode ? [
                    <GridActionsCellItem
                        key="discord"
                        icon={<Chat/>}
                        label="Create Discord Channel"
                        onClick={() => createDiscordChannel(params.row.id)}
                    />,
                    <TrainingAssignmentDeleteButton key="delete" assignment={params.row}/>,
                ] : []),
            ],
            flex: 1
        },
    ];

    const createDiscordChannel = (assignmentId: string) => {
        toast.warning("Creating Discord channel. This may take a few seconds. Do not spam the button!");

        createDiscordTrainingChannel(assignmentId).then((ok) => {
            if (ok) {
                toast.success('Discord channel created successfully!');
            } else {
                toast.error('Failed to create Discord channel. Please try again later or contact the WM.');
            }
        });
    }

    return (
        <DataTable
            columns={columns}
            fetchData={async (pagination, sort, filter) => {
                const assignments = await fetchTrainingAssignments(pagination, sort, filter);
                return {data: assignments[1], rowCount: assignments[0]};
            }}
        />
    );
}