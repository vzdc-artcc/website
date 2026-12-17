import {getActiveSplits} from "@/lib/eventSplitQueries";

export const dynamic = 'force-dynamic';

// read by the ASX. the ids are the ids of the sectors in the IDS
export async function GET() {
    return Response.json(await getActiveSplits(new Date()));
}
