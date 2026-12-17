import 'server-only';

import {cache} from "react";
import {z} from "zod";
import {requestTimeout} from "@/lib/timeout";

const {IDS_SECTORS_URL} = process.env;

const idsSectorsZ = z.array(z.object({
    id: z.string(),
    identifier: z.string(),
    frequency: z.string(),
    facilityId: z.string(),
    isEnroute: z.boolean(),
})).min(1); // the IDS has no sectors for a moment while it imports a configuration

export type IdsSector = z.infer<typeof idsSectorsZ>[number];

// null when the IDS cannot be reached. this is not stored in the data cache, because next serves an expired entry once
// more before it loads a new one, and the event manager is opened too rarely for that
export const getIdsSectors = cache(async (): Promise<IdsSector[] | null> => {
    if (!IDS_SECTORS_URL) return null;

    try {
        const res = await fetch(IDS_SECTORS_URL, {
            cache: 'no-store',
            signal: requestTimeout(),
        });

        if (!res.ok) {
            console.error(`Could not load the IDS sectors: ${res.status}`);
            return null;
        }

        return idsSectorsZ.parse(await res.json());
    } catch (e) {
        console.error('Could not load the IDS sectors:', e);
        return null;
    }
});

export const getIdsSectorName = (sector: IdsSector) => `${sector.facilityId} - ${sector.identifier}`;
