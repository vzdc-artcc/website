import 'server-only';

import {cache} from "react";
import prisma from "@/lib/db";
import {getSplitWindow, isSplitActive} from "@/lib/eventSplit";

const MAX_BUFFER = 1000 * 60 * 60 * 2;

const splitSelect = {
    id: true,
    startOffset: true,
    endOffset: true,
    sectors: {
        select: {
            sectorId: true,
            name: true,
            primary: true,
        },
        orderBy: {
            name: 'asc',
        },
    },
} as const;

// the alert and the form of the event manager share one query
export const getEventSplits = cache(async (eventId: string) => prisma.eventSplit.findMany({
    where: {
        eventId,
    },
    select: splitSelect,
    orderBy: {
        id: 'asc',
    },
}));

export type EventSplitWithSectors = Awaited<ReturnType<typeof getEventSplits>>[number];

// the events whose splits can be copied, latest first
export const getSplitSources = async (exceptEventId: string) => prisma.event.findMany({
    where: {
        id: {
            not: exceptEventId,
        },
        splits: {
            some: {},
        },
    },
    select: {
        id: true,
        name: true,
        start: true,
    },
    orderBy: {
        start: 'desc',
    },
    take: 20,
});

export type SplitSource = Awaited<ReturnType<typeof getSplitSources>>[number];

// the splits of all visible events at this moment. nothing has to switch them on or off
export const getActiveSplits = async (now: Date) => {
    const events = await prisma.event.findMany({
        where: {
            archived: null,
            hidden: false,
            start: {
                lte: new Date(now.getTime() + MAX_BUFFER),
            },
            end: {
                gte: new Date(now.getTime() - MAX_BUFFER),
            },
            splits: {
                some: {},
            },
        },
        select: {
            start: true,
            end: true,
            enableBufferTimes: true,
            splits: {
                select: splitSelect,
            },
        },
    });

    const active = events
        .flatMap((event) => event.splits
            .filter((split) => isSplitActive(event, split, now))
            .map((split) => ({...split, start: getSplitWindow(event, split).start})))
        .sort((a, b) => b.start.getTime() - a.start.getTime());

    // two events can overlap. the split that started last has the sector
    const taken = new Set<string>();

    return active.flatMap(({sectors}) => {
        const free = sectors.filter(({sectorId}) => !taken.has(sectorId));
        const primary = free.find((sector) => sector.primary);
        if (!primary) return [];

        free.forEach(({sectorId}) => taken.add(sectorId));

        return [{
            primarySectorId: primary.sectorId,
            secondarySectorIds: free.filter((sector) => !sector.primary).map(({sectorId}) => sectorId),
        }];
    });
}
