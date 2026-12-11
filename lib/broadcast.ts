import 'server-only';

import prisma from "@/lib/db";

// broadcasts are deleted 6 months after they were last updated
export const deleteStaleBroadcasts = () => prisma.changeBroadcast.deleteMany({
    where: {
        timestamp: {
            lt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30 * 6),
        },
    },
});
