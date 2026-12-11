import 'server-only';

import {LogModel, LogType} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {DEV_CIDS, isDebugCid} from "@/lib/key";
import {getSession} from "@/lib/permissions";

// writes a log entry for the current user. this is not an action, so the client cannot write logs directly.
export const log = async (type: LogType, model: LogModel, message: string) => {

    const session = await getSession();

    if (session && !isDebugCid(DEV_CIDS, session.user.cid)) {
        await prisma.log.create({
            data: {
                user: {
                    connect: {
                        id: session.user.id,
                    }
                },
                timestamp: new Date(),
                type,
                model,
                message,
            }
        })
    }
}
