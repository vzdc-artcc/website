import {getPositionTimeBounds} from "@/lib/event";

// shared by the split form, the action that saves it, and the API that other ARTCCs read

const MINUTE = 1000 * 60;

type EventTimes = { start: Date, end: Date, enableBufferTimes: boolean, };

export type SplitTimes = { startOffset: number | null, endOffset: number | null, };

export type SplitSector = { sectorId: string, name: string, primary: boolean, };

export type EventSplitInput = SplitTimes & { primarySectorId: string, secondarySectorIds: string[], };

export const getSplitSectorIds = (split: EventSplitInput) => [split.primarySectorId, ...split.secondarySectorIds];

export const getOffset = (event: { start: Date }, date: Date) => Math.round((date.getTime() - event.start.getTime()) / MINUTE);

export const getOffsetDate = (event: { start: Date }, offset: number) => new Date(event.start.getTime() + offset * MINUTE);

// the times of the event can change after its splits were saved, so a split never goes past them.
// the end is before the start when nothing of the split is left
export const getSplitWindow = (event: EventTimes, {startOffset, endOffset}: SplitTimes) => {
    const {minStart, maxEnd} = getPositionTimeBounds(event);
    const start = startOffset === null ? event.start : getOffsetDate(event, startOffset);
    const end = endOffset === null ? event.end : getOffsetDate(event, endOffset);

    return {
        start: start < minStart ? minStart : start,
        end: end > maxEnd ? maxEnd : end,
    };
}

export const isSplitEmpty = (event: EventTimes, split: SplitTimes) => {
    const {start, end} = getSplitWindow(event, split);
    return start >= end;
}

export const isSplitActive = (event: EventTimes, split: SplitTimes, now: Date) => {
    const {start, end} = getSplitWindow(event, split);
    return start <= now && now < end;
}

export const areSplitsConcurrent = (event: EventTimes, a: SplitTimes, b: SplitTimes) => {
    const windowA = getSplitWindow(event, a);
    const windowB = getSplitWindow(event, b);
    return windowA.start < windowB.end && windowB.start < windowA.end;
}

// the id of a sector that is in two splits at the same time
export const findSplitConflict = (event: EventTimes, splits: EventSplitInput[]): string | undefined => {
    for (const [index, split] of splits.entries()) {
        const ids = getSplitSectorIds(split);
        const ownDuplicate = ids.find((id, i) => ids.indexOf(id) !== i);
        if (ownDuplicate) return ownDuplicate;

        for (const other of splits.slice(index + 1)) {
            if (!areSplitsConcurrent(event, split, other)) continue;

            const shared = getSplitSectorIds(other).find((id) => ids.includes(id));
            if (shared) return shared;
        }
    }
}
