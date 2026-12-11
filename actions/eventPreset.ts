'use server';

import prisma from "@/lib/db";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {isEventStaff, verifyPermission} from "@/lib/permissions";
import {sortOrderBy, stringFilter} from "@/lib/dataGrid";

export const fetchEventPresets = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isEventStaff);

    return prisma.$transaction([
        prisma.eventPositionPreset.count({
            where: getWhere(filter),
        }),
        prisma.eventPositionPreset.findMany({
            orderBy: sortOrderBy(sort, ['name']),
            where: getWhere(filter),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.EventPositionPresetWhereInput => {
    if (!filter || !filter.value) {
        return {};
    }

    switch (filter.field) {
        case 'name':
            return {
                name: stringFilter(filter),
            };
        case 'positions':
            return {
                positions: {
                    hasSome: String(filter.value).split(','),
                },
            }
        default:
            return {};
    }
}

export const deleteEventPreset = async (id: string) => {
    await verifyPermission(isEventStaff);

    const positionPreset = await prisma.eventPositionPreset.delete({
        where: {
            id,
        }
    });

    revalidatePath('/events/admin/event-presets', 'layout');

    after(() => log('DELETE', 'EVENT_POSITION_PRESET', `Deleted event position preset '${positionPreset.name}'`));
}

export const createOrUpdateEventPreset = async (formData: FormData) => {
    await verifyPermission(isEventStaff);

    const presetZ = z.object({
        id: z.string().optional(),
        name: z.string().min(1, 'Name must be at least 1 character long'),
        positions: z.array(z.string()),
    });

    const result = presetZ.safeParse({
        id: formData.get('id') as string,
        name: formData.get('name') as string,
        positions: ((formData.get('positions') as string) || '').split(',').filter((position) => !!position),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const positionPreset = await prisma.eventPositionPreset.upsert({
        where: {
            id: result.data.id || '',
        },
        update: {
            name: result.data.name,
            positions: {
                set: result.data.positions,
            },
        },
        create: {
            name: result.data.name,
            positions: {
                set: result.data.positions,
            },
        },
    });

    after(() => log(result.data.id ? 'UPDATE' : 'CREATE', 'EVENT_POSITION_PRESET', `${result.data.id ? 'Updated' : 'Created'} event position preset '${positionPreset.name}'`));

    revalidatePath('/events/admin/event-presets', 'layout');

    return {positionPreset};
}