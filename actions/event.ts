'use server';

import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {after} from "next/server";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {EventType, Prisma} from "@/generated/prisma/client";
import {eventZ, toMinute} from "@/lib/event";
import {UTApi} from "uploadthing/server";
import {revalidatePath} from "next/cache";
import {sendEventPositionRemovalEmail} from "./mail/event";
import {User} from "@/types/auth";
import {isEventStaff, verifyPermission} from "@/lib/permissions";
import {sortOrderBy, stringFilter} from "@/lib/dataGrid";
import {sendAllEmails} from "@/lib/email";

const ut = new UTApi();

export const fetchEvents = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem, archived?: boolean) => {
    await verifyPermission(isEventStaff);

    return prisma.$transaction([
        prisma.event.count({
            where: getWhere(filter, archived),
        }),
        prisma.event.findMany({
            orderBy: sortOrderBy(sort, ['name', 'type', 'start', 'end', 'hidden', 'opsPlanPublished']),
            where: getWhere(filter, archived),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            select: {
                id: true,
                name: true,
                type: true,
                start: true,
                end: true,
                bannerKey: true,
                opsPlanPublished: true,
                hidden: true,
            },
        })
    ]);
}

const getWhere = (filter?: GridFilterItem, archived?: boolean): Prisma.EventWhereInput => {
    const baseWhere: Prisma.EventWhereInput = {
        archived: archived ? {not: null} : null
    };

    if (!filter || filter.value === undefined || filter.value === '') {
        return baseWhere;
    }

    switch (filter.field) {
        case 'name':
            return {
                ...baseWhere,
                name: stringFilter(filter),
            };
        case 'type':
            return {
                ...baseWhere,
                type: filter.value as EventType,
            };
        case 'hidden':
            return {
                ...baseWhere,
                hidden: String(filter.value) === 'true',
            };
        default:
            return baseWhere;
    }
}

export const upsertEvent = async (formData: FormData) => {
    await verifyPermission(isEventStaff);

    const result = eventZ.safeParse({
        id: formData.get('id'),
        name: formData.get('name'),
        host: formData.get('host'),
        start: toMinute(new Date(formData.get('start') as string)),
        end: toMinute(new Date(formData.get('end') as string)),
        type: formData.get('type'),
        enableBufferTimes: formData.get('enableBufferTimes') === 'true',
        description: formData.get('description'),
        bannerImage: formData.get('bannerImage') as File,
        bannerUrl: (formData.get('bannerUrl') as string) || undefined,
        featuredFields: JSON.parse(formData.get('featuredFields') as string || '[]'),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {data} = result;
    const existingEvent = data.id ? await prisma.event.findUnique({
        where: {
            id: data.id,
        },
        select: {
            bannerKey: true,
        },
    }) : null;

    let bannerKey = existingEvent?.bannerKey;

    if ((data.bannerImage as File)?.size > 0) {
        const res = await ut.uploadFiles(data.bannerImage as File);

        if (!res.data) {
            return {errors: [{message: 'Failed to upload banner image.'}]};
        }

        bannerKey = res.data.key;
    } else if (data.bannerUrl) {
        const res = await ut.uploadFilesFromUrl(data.bannerUrl);

        if (!res.data) {
            return {errors: [{message: 'Failed to upload banner image from URL.'}]};
        }

        bannerKey = res.data.key;
    }

    const eventData = {
        name: data.name,
        start: data.start,
        end: data.end,
        host: data.host,
        type: data.type,
        enableBufferTimes: data.enableBufferTimes,
        description: data.description,
        featuredFields: data.featuredFields,
        bannerKey,
    };

    const event = await prisma.event.upsert({
        where: {
            id: data.id || '',
        },
        update: eventData,
        create: {
            ...eventData,
            hidden: true,
        },
    });

    revalidatePath('/events', 'layout');

    after(async () => {
        // the old banner is only removed once the event points at the new one
        if (existingEvent?.bannerKey && existingEvent.bannerKey !== bannerKey) {
            await ut.deleteFiles(existingEvent.bannerKey).catch(console.error);
        }
        await log(data.id ? "UPDATE" : "CREATE", "EVENT", `${data.id ? 'Updated' : 'Created'} event ${data.name}.`);
    });

    return {event: {id: event.id}};
}

export const deleteEvent = async (id: string) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.delete({
        where: {
            id,
        },
        include: {
            positions: {
                include: {
                    user: true,
                },
            },
        },
    });

    after(async () => {
        await log("DELETE", "EVENT", `Deleted event ${event.name}.`);

        if (event.bannerKey) {
            await ut.deleteFiles(event.bannerKey).catch(console.error);
        }

        await sendAllEmails(event.positions.map((position) => sendEventPositionRemovalEmail(position.user as User, position, event)));
    });

    revalidatePath('/events', 'layout');
}

export const updateEventPresetPositions = async (eventId: string, positions: string[]) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.update({
        where: {
            id: eventId,
        },
        data: {
            presetPositions: {
                set: positions,
            },
        },
    });

    revalidatePath(`/events/admin/events/${eventId}/manager`);

    after(() => log("UPDATE", "EVENT", `Updated '${event.name}' preset positions.`));
}