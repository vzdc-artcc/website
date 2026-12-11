import 'server-only';

import prisma from "@/lib/db";
import {Prisma} from "@/generated/prisma/client";
import SyncTimesUncheckedUpdateInput = Prisma.SyncTimesUncheckedUpdateInput;

export const updateSyncTime = async (data: SyncTimesUncheckedUpdateInput) => {

    const oldSync = await prisma.syncTimes.findFirst();

    if (oldSync) {
        await prisma.syncTimes.update({
            where: {id: oldSync.id},
            data,
        });
    } else {
        await prisma.syncTimes.create({
            data: {
                roster: data.roster as Date,
                stats: data.stats as Date,
                loas: data.loas as Date,
                events: data.events as Date,
                soloCert: data.soloCert as Date,
                appointments: data.appointments as Date,
            },
        });
    }

}
// stamps the start of a run, or returns false when another run started less than gapMs ago
export const claimSyncRun = async (field: 'stats', gapMs: number) => {
    const now = new Date();
    const sync = await prisma.syncTimes.findFirst({select: {id: true}});

    if (!sync) {
        await updateSyncTime({[field]: now});
        return true;
    }

    // the condition and the stamp are one statement, so two runs cannot both claim it
    const {count} = await prisma.syncTimes.updateMany({
        where: {
            id: sync.id,
            OR: [
                {[field]: null},
                {[field]: {lt: new Date(now.getTime() - gapMs)}},
            ],
        },
        data: {[field]: now},
    });

    return count > 0;
}
