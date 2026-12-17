'use server';

import prisma from "@/lib/db";
import {after} from "next/server";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {log} from "@/actions/lib/log";
import {EventSplitInput, findSplitConflict, getOffset, getSplitSectorIds, isSplitEmpty} from "@/lib/eventSplit";
import {getEventSplits} from "@/lib/eventSplitQueries";
import {getIdsSectorName, getIdsSectors} from "@/lib/idsSectors";
import {isEventStaff, verifyPermission} from "@/lib/permissions";
import {getPositionTimeBounds} from "@/lib/event";

// the splits of another event, to copy them into the form
export const fetchEventSplits = async (eventId: string) => {
    await verifyPermission(isEventStaff);

    return getEventSplits(eventId);
}

// replaces all splits of the event
export const saveEventSplits = async (eventId: string, splits: EventSplitInput[]) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.findUnique({where: {id: eventId}});

    if (!event) {
        return {errors: [{message: 'Event not found'}]};
    }

    const {minStart, maxEnd} = getPositionTimeBounds(event);
    const offsetZ = z.number().int()
        .min(getOffset(event, minStart), {error: 'Split times must be within the event'})
        .max(getOffset(event, maxEnd), {error: 'Split times must be within the event'})
        .nullable();

    const result = z.array(z.object({
        primarySectorId: z.string().min(1, {error: 'Every split needs a primary sector'}),
        secondarySectorIds: z.array(z.string()),
        startOffset: offsetZ,
        endOffset: offsetZ,
    })).safeParse(splits);

    if (!result.success) {
        return {errors: result.error.issues.map(({message}) => ({message}))};
    }

    if (result.data.some((split) => isSplitEmpty(event, split))) {
        return {errors: [{message: 'Every split must end after it starts'}]};
    }

    const sectors = await getIdsSectors();

    if (!sectors) {
        return {errors: [{message: 'Could not reach the I.D.S. to check the sectors. Nothing was saved'}]};
    }

    const names = new Map(sectors.map((sector) => [sector.id, getIdsSectorName(sector)]));

    if (result.data.flatMap(getSplitSectorIds).some((id) => !names.has(id))) {
        return {errors: [{message: 'A sector is no longer in the I.D.S. Remove or replace it'}]};
    }

    const conflict = findSplitConflict(event, result.data);

    if (conflict) {
        return {errors: [{message: `${names.get(conflict)} is in more than one split at the same time`}]};
    }

    await prisma.$transaction([
        prisma.eventSplit.deleteMany({where: {eventId: event.id}}),
        ...result.data.map((split) => prisma.eventSplit.create({
            data: {
                eventId: event.id,
                startOffset: split.startOffset,
                endOffset: split.endOffset,
                sectors: {
                    create: getSplitSectorIds(split).map((id) => ({
                        sectorId: id,
                        name: names.get(id)!,
                        primary: id === split.primarySectorId,
                    })),
                },
            },
        })),
    ]);

    after(() => log("UPDATE", "EVENT", `Updated the sector splits of event ${event.name}: ${result.data.length} split(s)`));

    revalidatePath(`/events/admin/events/${event.id}/manager`);

    return {};
}
