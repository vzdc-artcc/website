import {Alert} from "@mui/material";
import {Event} from "@/generated/prisma/client";
import {isSplitEmpty} from "@/lib/eventSplit";
import {getEventSplits} from "@/lib/eventSplitQueries";
import {getIdsSectors} from "@/lib/idsSectors";

// the sectors and the times of the event can change after the splits were saved, and the form is in a closed accordion
export default async function EventSplitAlert({event}: { event: Event, }) {
    if (event.archived) return null;

    const splits = await getEventSplits(event.id);

    if (splits.length === 0) return null;

    const ids = (await getIdsSectors())?.map((sector) => sector.id);
    const missing = ids ? splits.flatMap((split) => split.sectors).filter((sector) => !ids.includes(sector.sectorId)) : [];
    const empty = splits.filter((split) => isSplitEmpty(event, split));

    if (missing.length === 0 && empty.length === 0) return null;

    return (
        <Alert severity="warning">
            Check the sector splits of this event.
            {missing.length > 0 && ` No longer in the I.D.S.: ${[...new Set(missing.map((sector) => sector.name))].join(', ')}.`}
            {empty.length > 0 && ` Outside of the event times: ${empty.map((split) => split.sectors.find((sector) => sector.primary)?.name).join(', ')}.`}
        </Alert>
    );
}
