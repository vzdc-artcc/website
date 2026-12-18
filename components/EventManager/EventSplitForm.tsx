'use client';
import React, {useState} from "react";
import {Alert, Autocomplete, Box, Button, Card, CardContent, Grid, Stack, TextField} from "@mui/material";
import {Add, Delete, PlaylistAdd} from "@mui/icons-material";
import {DateTimePicker, LocalizationProvider} from "@mui/x-date-pickers";
import {AdapterDayjs} from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import Form from "next/form";
import {toast} from "react-toastify";
import {fetchEventSplits, saveEventSplits} from "@/actions/eventSplit";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {formatZuluDate} from "@/lib/date";
import {getPositionTimeBounds} from "@/lib/event";
import {
    areSplitsConcurrent,
    EventSplitInput,
    getOffset,
    getOffsetDate,
    getSplitSectorIds,
    isSplitEmpty,
    SplitSector,
    SplitTimes
} from "@/lib/eventSplit";

dayjs.extend(utc);

type EventTimes = { id: string, start: Date, end: Date, enableBufferTimes: boolean, };

type SectorOption = { id: string, name: string, facilityId: string, isEnroute: boolean, };

type SavedSplit = SplitTimes & { id: string, sectors: SplitSector[], };

type Row = EventSplitInput & { key: string, };

const MISSING_GROUP = 'No longer in the I.D.S.';

export default function EventSplitForm({event, splits, sources, sectors}: {
    event: EventTimes,
    splits: SavedSplit[],
    sources: { id: string, name: string, start: Date, }[],
    sectors: SectorOption[],
}) {

    const {minStart, maxEnd} = getPositionTimeBounds(event);

    const toRow = ({id, sectors, startOffset, endOffset}: SavedSplit): Row => ({
        key: id,
        primarySectorId: sectors.find((sector) => sector.primary)?.sectorId ?? '',
        secondarySectorIds: sectors.filter((sector) => !sector.primary).map((sector) => sector.sectorId),
        startOffset,
        // this event can be shorter than the one that the split was made for
        endOffset: endOffset !== null && endOffset > getOffset(event, maxEnd) ? null : endOffset,
    });

    const [rows, setRows] = useState<Row[]>(() => splits.map(toRow));
    // names of the sectors that the IDS does not have anymore
    const [savedNames, setSavedNames] = useState(() => getNames(splits));
    const [copying, setCopying] = useState(false);

    const getOption = (id: string): SectorOption => sectors.find((sector) => sector.id === id)
        ?? {id, name: savedNames[id] ?? id, facilityId: MISSING_GROUP, isEnroute: false,};

    const usedIds = rows.flatMap(getSplitSectorIds);
    const missing = [...new Set(usedIds)].filter((id) => id && !sectors.some((sector) => sector.id === id));
    const uncovered = sectors.filter((sector) => sector.isEnroute && !usedIds.includes(sector.id));
    const coversEnroute = sectors.some((sector) => sector.isEnroute && usedIds.includes(sector.id));

    const updateRow = (key: string, changes: Partial<Row>) =>
        setRows((prev) => prev.map((row) => row.key === key ? {...row, ...changes} : row));

    const addRow = () => setRows((prev) => [...prev, {
        key: crypto.randomUUID(),
        primarySectorId: '',
        secondarySectorIds: [],
        startOffset: null,
        endOffset: null,
    }]);

    // the sectors of the primary sector's facility that nobody else has at that time
    const addRemaining = (row: Row) => {
        const taken = rows.filter((other) => other.key === row.key || areSplitsConcurrent(event, row, other)).flatMap(getSplitSectorIds);
        const {facilityId} = getOption(row.primarySectorId);

        updateRow(row.key, {
            secondarySectorIds: [
                ...row.secondarySectorIds,
                ...sectors.filter((sector) => sector.facilityId === facilityId && !taken.includes(sector.id)).map((sector) => sector.id),
            ],
        });
    };

    const copyFrom = async (eventId: string) => {
        setCopying(true);
        try {
            const copied = await fetchEventSplits(eventId);
            setSavedNames((prev) => ({...prev, ...getNames(copied)}));
            setRows(copied.map(toRow));
            toast.info('Splits copied. Save to use them for this event.');
        } catch {
            toast.error('The splits could not be copied.');
        } finally {
            setCopying(false);
        }
    };

    const handleSubmit = async () => {
        const {errors} = await saveEventSplits(event.id, rows.map(({primarySectorId, secondarySectorIds, startOffset, endOffset}) =>
            ({primarySectorId, secondarySectorIds, startOffset, endOffset})));

        if (errors) {
            toast.error([...new Set(errors.map((e) => e.message))].join('. '));
            return;
        }

        toast.success('Sector splits saved successfully!');
    };

    const renderTimePicker = (row: Row, field: 'startOffset' | 'endOffset', label: string, emptyText: string) => {
        const offset = row[field];

        return (
            <DateTimePicker
                sx={{width: '100%',}}
                // without it, an empty field takes what is picked as the browser's local time
                timezone="UTC"
                ampm={false}
                label={label}
                minDateTime={dayjs.utc(minStart)}
                maxDateTime={dayjs.utc(maxEnd)}
                value={offset === null ? null : dayjs.utc(getOffsetDate(event, offset))}
                onChange={(value) => {
                    if (value && !value.isValid()) return;
                    updateRow(row.key, {[field]: value ? getOffset(event, value.toDate()) : null});
                }}
                slotProps={{field: {clearable: true,}, textField: {helperText: emptyText,},}}
            />
        );
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
            <Form action={handleSubmit}>
                <Stack spacing={2}>
                    {sources.length > 0 && (
                        <Autocomplete
                            options={sources}
                            value={null}
                            blurOnSelect
                            disabled={copying}
                            getOptionKey={(option) => option.id}
                            getOptionLabel={(option) => `${option.name} (${formatZuluDate(option.start)})`}
                            onChange={(_, source) => source && copyFrom(source.id)}
                            renderInput={(params) => <TextField {...params} variant="filled" label="Copy from another event"
                                                                helperText="Replaces the splits below. Nothing is saved until you press Save."/>}
                        />
                    )}
                    {missing.length > 0 && (
                        <Alert severity="warning">
                            No longer in the I.D.S.: {missing.map((id) => getOption(id).name).join(', ')}. Remove or replace
                            them before you save.
                        </Alert>
                    )}
                    {rows.map((row) => (
                        <Card key={row.key} variant="outlined">
                            <CardContent>
                                <Grid container spacing={2} columns={2}>
                                    <Grid size={2}>
                                        <Autocomplete
                                            options={sectors}
                                            groupBy={(option) => option.facilityId}
                                            getOptionKey={(option) => option.id}
                                            getOptionLabel={(option) => option.name}
                                            isOptionEqualToValue={(option, value) => option.id === value.id}
                                            value={row.primarySectorId ? getOption(row.primarySectorId) : null}
                                            onChange={(_, sector) => updateRow(row.key, {
                                                primarySectorId: sector?.id ?? '',
                                                secondarySectorIds: row.secondarySectorIds.filter((id) => id !== sector?.id),
                                            })}
                                            renderInput={(params) => <TextField {...params} variant="filled" label="Primary Sector"
                                                                                helperText="The sector that the controller is logged in as."/>}
                                        />
                                    </Grid>
                                    <Grid size={2}>
                                        <Autocomplete
                                            multiple
                                            disableCloseOnSelect
                                            options={sectors.filter((sector) => sector.id !== row.primarySectorId)}
                                            groupBy={(option) => option.facilityId}
                                            getOptionKey={(option) => option.id}
                                            getOptionLabel={(option) => option.name}
                                            isOptionEqualToValue={(option, value) => option.id === value.id}
                                            value={row.secondarySectorIds.map(getOption)}
                                            onChange={(_, selected) => updateRow(row.key, {secondarySectorIds: selected.map((sector) => sector.id)})}
                                            renderInput={(params) => <TextField {...params} variant="filled" label="Other Sectors"
                                                                                helperText="Leave empty if the controller only has the primary sector."/>}
                                        />
                                    </Grid>
                                    <Grid size={{xs: 2, md: 1,}}>
                                        {renderTimePicker(row, 'startOffset', 'Start (Zulu)', `Empty: event start (${formatZuluDate(event.start)})`)}
                                    </Grid>
                                    <Grid size={{xs: 2, md: 1,}}>
                                        {renderTimePicker(row, 'endOffset', 'End (Zulu)', `Empty: event end (${formatZuluDate(event.end)})`)}
                                    </Grid>
                                    {isSplitEmpty(event, row) && (
                                        <Grid size={2}>
                                            <Alert severity="warning">This split has no time left within the event.</Alert>
                                        </Grid>
                                    )}
                                    <Grid size={2}>
                                        <Button startIcon={<PlaylistAdd/>} disabled={!row.primarySectorId} sx={{mr: 1,}}
                                                onClick={() => addRemaining(row)}>Add remaining sectors</Button>
                                        <Button color="error" startIcon={<Delete/>}
                                                onClick={() => setRows((prev) => prev.filter((other) => other.key !== row.key))}>Remove split</Button>
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>
                    ))}
                    {coversEnroute && uncovered.length > 0 && (
                        <Alert severity="info">
                            Enroute sectors without a split: {uncovered.map((sector) => sector.name).join(', ')}
                        </Alert>
                    )}
                    <Box>
                        <Button variant="outlined" size="large" startIcon={<Add/>} onClick={addRow} sx={{mr: 2,}}>Add split</Button>
                        <FormSaveButton/>
                    </Box>
                </Stack>
            </Form>
        </LocalizationProvider>
    );
}

const getNames = (splits: SavedSplit[]): Record<string, string> =>
    Object.fromEntries(splits.flatMap((split) => split.sectors).map(({sectorId, name}) => [sectorId, name]));
