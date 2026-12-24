'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {sendBroadcastPostedEmail} from "@/actions/mail/broadcast";
import {User} from "@/types/auth";
import {revalidatePath} from "next/cache";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {sortOrderBy, stringFilter} from "@/lib/dataGrid";

export const fetchBroadcasts = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isStaff);

    const orderBy: Prisma.ChangeBroadcastOrderByWithRelationInput = sort[0]?.field === 'file' ? {
        file: {
            name: sort[0].sort === 'asc' ? 'asc' : 'desc',
        },
    } : sortOrderBy(sort, ['title', 'timestamp', 'exemptStaff']);

    return prisma.$transaction([
        prisma.changeBroadcast.count({
            where: getWhere(filter),
        }),
        prisma.changeBroadcast.findMany({
            orderBy,
            where: getWhere(filter),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            select: {
                id: true,
                title: true,
                timestamp: true,
                exemptStaff: true,
                file: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                _count: {
                    select: {
                        unseenBy: true,
                        seenBy: true,
                        agreedBy: true,
                    },
                },
            },
        })
    ]);
}

// the controllers who have or have not reviewed a broadcast, loaded when staff open the list
export const fetchBroadcastReviewers = async (id: string, agreed: boolean) => {
    await verifyPermission(isStaff);

    const select = {
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
            rating: true,
        },
        orderBy: {
            lastName: 'asc' as const,
        },
    };

    const broadcast = await prisma.changeBroadcast.findUnique({
        where: {
            id,
        },
        select: {
            agreedBy: agreed ? select : false,
            unseenBy: agreed ? false : select,
            seenBy: agreed ? false : select,
        },
    });

    if (!broadcast) {
        return [];
    }

    return agreed ? broadcast.agreedBy : [...broadcast.unseenBy, ...broadcast.seenBy]
        .sort((a, b) => (a.lastName || '').localeCompare(b.lastName || ''));
}

const getWhere = (filter?: GridFilterItem): Prisma.ChangeBroadcastWhereInput => {
    if (!filter || filter.value === undefined || filter.value === '') {
        return {};
    }

    switch (filter.field) {
        case 'title':
            return {
                title: stringFilter(filter),
            };
        case 'file':
            return {
                file: {
                    name: stringFilter(filter),
                },
            };
        case 'exemptStaff':
            return {
                exemptStaff: filter.value === 'true',
            };
        default:
            return {};
    }
}

export const createOrUpdateBroadcast = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const broadcastZ = z.object({
        id: z.string().optional(),
        title: z.string().min(1, 'Title must be at least 1 character long.'),
        description: z.string().min(1, 'Description must be at least 1 character long.'),
        users: z.array(z.string()),
        file: z.string().optional(),
        exemptStaff: z.boolean(),
    }).refine((data) => !!data.id || data.users.length > 0, {
        message: 'Select at least one group to broadcast to.',
    });

    const result = broadcastZ.safeParse({
        id: formData.get('id') as string,
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        users: ((formData.get('users') as string) || '').split(',').filter((id) => !!id),
        file: formData.get('file') as string,
        exemptStaff: formData.get('exemptStaff') === 'on',
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    let broadcast;

    if (result.data.id) {
        broadcast = await prisma.changeBroadcast.update({
            where: {
                id: result.data.id,
            },
            data: {
                title: result.data.title,
                description: result.data.description,
                file: result.data.file ? {
                    connect: {
                        id: result.data.file,
                    },
                } : {
                    disconnect: true,
                },
                timestamp: new Date(),
            },
        });

    } else {
        // exempt staff agree to the broadcast when it is created instead of being asked to review it
        const staffIds = result.data.exemptStaff ? (await prisma.user.findMany({
            where: {
                roles: {
                    has: 'STAFF',
                },
            },
            select: {
                id: true,
            },
        })).map((user) => user.id) : [];

        broadcast = await prisma.changeBroadcast.create({
            data: {
                title: result.data.title,
                description: result.data.description,
                file: result.data.file ? {
                    connect: {
                        id: result.data.file,
                    },
                } : undefined,
                timestamp: new Date(),
                exemptStaff: result.data.exemptStaff,
                unseenBy: {
                    connect: result.data.users.filter((id) => !staffIds.includes(id)).map((id) => ({id})),
                },
                agreedBy: {
                    connect: staffIds.map((id) => ({id})),
                },
            },
        });

        const recipients = await prisma.user.findMany({
            where: {
                id: {
                    in: result.data.users,
                },
            },
            select: {
                email: true,
            },
        });

        const postedBroadcast = broadcast;
        after(() => sendBroadcastPostedEmail(postedBroadcast, recipients.map((user) => user.email).filter((email): email is string => !!email)).catch(console.error));
    }

    revalidatePath('/admin/broadcasts', 'layout');
    revalidatePath('/profile/broadcasts');

    const {title} = broadcast;
    after(() => log(result.data.id ? 'UPDATE' : 'CREATE', 'BROADCAST', `${result.data.id ? 'Updated' : 'Created'} broadcast ${title}`));

    return {broadcast: {id: broadcast.id}};
}

export const deleteBroadcast = async (id: string) => {
    await verifyPermission(isStaff);

    const broadcast = await prisma.changeBroadcast.delete({
        where: {
            id,
        },
    });

    revalidatePath('/admin/broadcasts');
    revalidatePath('/profile/broadcasts');

    after(() => log('DELETE', 'BROADCAST', `Deleted broadcast ${broadcast.title}`));
}
