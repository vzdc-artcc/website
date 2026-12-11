import 'server-only';

import {NextRequest} from "next/server";
import {timingSafeEqual} from "crypto";
import {getSession} from "@/lib/permissions";

const {UPDATER_KEY} = process.env;

const isUpdaterKey = (apiKey: string | null) => {
    if (!apiKey || !UPDATER_KEY) return false;

    const given = Buffer.from(apiKey);
    const expected = Buffer.from(UPDATER_KEY);

    return given.length === expected.length && timingSafeEqual(given, expected);
}

// the updater sends its key; a logged in webmaster can also run an update by hand
export const verifyUpdaterKey = async (req: NextRequest) => {
    const apiKey = req.headers.get('API-Key');

    if (isUpdaterKey(apiKey)) {
        return true;
    }

    const session = await getSession();

    if (session?.user.staffPositions.includes('WM')) {
        return true;
    }

    console.log(`Updater origin verification failed. Expected: API Key Present: ${apiKey ? 'Yes' : 'No'}`);
    return false;
}
