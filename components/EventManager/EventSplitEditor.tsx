import {Alert, Stack, Typography} from "@mui/material";
import {Event} from "@/generated/prisma/client";
import EventSplitForm from "@/components/EventManager/EventSplitForm";
import {formatZuluDate} from "@/lib/date";
import {getSplitWindow} from "@/lib/eventSplit";
import {EventSplitWithSectors, getEventSplits, getSplitSources} from "@/lib/eventSplitQueries";
import {getIdsSectorName, getIdsSectors} from "@/lib/idsSectors";

export default async function EventSplitEditor({event}: { event: Event, }) {
    const [splits, sources, sectors] = await Promise.all([
        getEventSplits(event.id),
        getSplitSources(event.id),
        getIdsSectors(),
    ]);

    return (
        <Stack spacing={2}>
            <Typography>
                Other ARTCCs see these splits in the Airspace Explorer during the event. They start and end by themselves.
            </Typography>
            {(event.hidden || event.archived) && (
                <Alert severity="info">Nobody sees these splits while the event is {event.archived ? 'archived' : 'hidden'}.</Alert>
            )}
            {sectors ? (
                <EventSplitForm
                    event={{id: event.id, start: event.start, end: event.end, enableBufferTimes: event.enableBufferTimes,}}
                    splits={splits}
                    sources={sources}
                    sectors={sectors.map((sector) => ({
                        id: sector.id,
                        name: getIdsSectorName(sector),
                        facilityId: sector.facilityId,
                        isEnroute: sector.isEnroute,
                    }))}
                />
            ) : (
                <>
                    <Alert severity="error">
                        The sectors could not be loaded from the I.D.S., so the splits cannot be edited right now. Saved
                        splits still work.
                    </Alert>
                    {splits.map((split) => <SavedSplit key={split.id} event={event} split={split}/>)}
                </>
            )}
        </Stack>
    );
}

function SavedSplit({event, split}: { event: Event, split: EventSplitWithSectors, }) {
    const {start, end} = getSplitWindow(event, split);
    const secondary = split.sectors.filter((sector) => !sector.primary).map((sector) => sector.name);

    return (
        <Typography>
            <b>{split.sectors.find((sector) => sector.primary)?.name}</b> ({formatZuluDate(start)} - {formatZuluDate(end)})
            {secondary.length > 0 && `: ${secondary.join(', ')}`}
        </Typography>
    );
}
