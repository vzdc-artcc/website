'use client';
import React from 'react';
import {Box, Button, Stack, Tab, Tabs, Typography} from "@mui/material";
import {DataGrid, GridColDef, GridRowSelectionModel} from '@mui/x-data-grid';
import {getRating} from "@/lib/vatsim";
import {toast} from "react-toastify";
import {purgeControllers} from "@/actions/controller";
import {formatZuluDate} from "@/lib/date";

type PurgeRow = {
    id: string,
    controller: string,
    cid: string,
    email: string | null,
    rating: number,
    joinDate: Date,
    homeController: boolean,
    totalHours: number,
    totalTrainerHours: number,
    totalTrainingHours: number,
    openBroadcasts: number,
};

const emptySelection: GridRowSelectionModel = {type: 'include', ids: new Set()};

const columns: GridColDef[] = [
    {field: 'controller', headerName: 'Controller', flex: 1},
    {field: 'cid', headerName: 'CID', flex: 1},
    {field: 'email', headerName: 'Email', flex: 1},
    {field: 'rating', headerName: 'Rating', flex: 1, valueFormatter: (value: number) => getRating(value)},
    {field: 'totalHours', headerName: 'C Hrs', flex: 1, type: 'number', valueFormatter: (value: number) => value.toPrecision(3)},
    {field: 'totalTrainingHours', headerName: 'Training Hrs', flex: 1, type: 'number', valueFormatter: (value: number) => value.toPrecision(3)},
    {field: 'totalTrainerHours', headerName: 'Trainer Hrs', flex: 1, type: 'number', valueFormatter: (value: number) => value.toPrecision(3)},
    {field: 'joinDate', headerName: 'Joined', flex: 1, valueFormatter: (value: Date) => formatZuluDate(value)},
    {field: 'openBroadcasts', headerName: 'Open Broadcasts', flex: 1, type: 'number'},
];

export default function PurgeAssistantTable({controllers, userId, canPurge}: {
    controllers: PurgeRow[],
    userId: string,
    canPurge: boolean,
}) {

    const [selection, setSelection] = React.useState<GridRowSelectionModel>(emptySelection);
    const [clickedOnce, setClickedOnce] = React.useState<boolean>(false);
    const [disabled, setDisabled] = React.useState<boolean>(false);
    const [selectedRoster, setSelectedRoster] = React.useState<string>("home");

    const rows = controllers.filter((row) => row.homeController === (selectedRoster === "home"));

    // "select all" gives the rows that are not selected instead
    const selectedIds = selection.type === 'include' ?
        rows.filter((row) => selection.ids.has(row.id)).map((row) => row.id) :
        rows.filter((row) => !selection.ids.has(row.id)).map((row) => row.id);

    const handlePurge = async () => {
        setDisabled(true);
        if (selectedIds.includes(userId)) {
            toast("You cannot purge yourself.", {type: "error",});
            setDisabled(false);
            return;
        }
        if (!clickedOnce) {
            toast("THIS ACTION IS IRREVERSIBLE. Any staff positions or training positions will be removed. Click again to confirm purge.", {type: "warning",});
            setClickedOnce(true);
            setDisabled(false);
            return;
        }
        try {
            await purgeControllers(selectedIds);
            toast("Purge complete.", {type: "success",});
            setSelection(emptySelection);
        } catch {
            toast("The purge failed.  Please try again.", {type: "error",});
        }
        setClickedOnce(false);
        setDisabled(false);
    }

    if (controllers.length === 0) {
        return <Typography>No controllers match criteria</Typography>
    }

    const handleChange = (event: React.SyntheticEvent, newValue: string) => {
        setSelectedRoster(newValue);
        setSelection(emptySelection);
        setClickedOnce(false);
    }

    return (
        <Box>
            <Tabs variant="fullWidth" value={selectedRoster} onChange={handleChange}>
                <Tab label="Home" value="home"/>
                <Tab label="Visiting" value="visit"/>
            </Tabs>
            <DataGrid
                initialState={{sorting: {sortModel: [{field: 'totalHours', sort: 'desc',}]}}}
                rows={rows}
                columns={columns}
                sortingMode="client"
                filterMode="client"
                disableRowSelectionOnClick
                checkboxSelection
                rowSelectionModel={selection}
                onRowSelectionModelChange={setSelection}
                showToolbar
            />
            <Typography variant="h5" sx={{
                border: 4,
                borderRadius: 3,
                borderColor: 'lightgreen',
                p: 2,
                my: 1,
            }}><b>{selectedRoster.toUpperCase()}</b> ROSTER PURGE ONLY</Typography>
            <Stack
                direction="row"
                spacing={2}
                sx={{
                    alignItems: "center",
                    mt: 2
                }}>
                <Button variant="contained" color="error"
                        disabled={disabled || selectedIds.length === 0 || !canPurge}
                        size="large"
                        sx={{mt: 2,}}
                        onClick={handlePurge}>Purge {selectedIds.length} controller{selectedIds.length === 1 ? '' : 's'}</Button>
                {clickedOnce && <Button variant="contained" color="warning" size="large" onClick={() => {
                    setClickedOnce(false);
                }}>Cancel</Button>}
            </Stack>
        </Box>
    );
}
