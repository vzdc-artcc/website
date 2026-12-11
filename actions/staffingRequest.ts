'use server';

import prisma from "@/lib/db";
import {Prisma} from "@/generated/prisma/client";
import {after} from "next/server";
import {sortOrderBy, stringFilter, userSearchWhere} from "@/lib/dataGrid";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {validateCaptcha} from "@/actions/captcha";
import {isEventStaff, verifyPermission} from "@/lib/permissions";

export const createStaffingRequest = async (formData: FormData) => {
    const session = await verifyPermission();

    if (!(await validateCaptcha(formData.get('recaptchaToken') as string))) {
        return {errors: [{message: "Recaptcha validation failed"}]};
    }

    const staffingRequestZ = z.object({
        userId: z.string(),
        name: z.string().min(1, 'Name must be at least 1 character long'),
        description: z.string().min(1, 'Description must be at least 1 character long'),
    });

    const result = staffingRequestZ.safeParse({
        userId: session.user.id,
        name: formData.get('name') as string,
        description: formData.get('description') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const staffingRequest = await prisma.staffingRequest.create({
        data: {
            name: result.data.name,
            description: result.data.description,
            user: {
                connect: {
                    id: result.data.userId,
                }
            }
        }
    });

    revalidatePath("/events/admin/staffing-requests");
    return {staffingRequest: {id: staffingRequest.id}};
}

export const closeStaffingRequest = async (id: string) => {
    await verifyPermission(isEventStaff);

    const deletedStaffingRequest = await prisma.staffingRequest.delete({
        where: {
            id,
        },
    });

    after(() => log("DELETE", "STAFFING_REQUEST", `Deleted staffing request ${deletedStaffingRequest.name}`));
    revalidatePath("/events/admin/staffing-requests", 'layout');
}

export const fetchStaffingRequests = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isEventStaff);

    const orderBy: Prisma.StaffingRequestOrderByWithRelationInput = sort[0]?.field === 'cid' || sort[0]?.field === 'email' ? {
        user: {
            [sort[0].field]: sort[0].sort === 'asc' ? 'asc' : 'desc',
        },
    } : sortOrderBy(sort, ['name']);

    return prisma.$transaction([
        prisma.staffingRequest.count({
            where: getWhere(filter),
        }),
        prisma.staffingRequest.findMany({
            orderBy,
            where: getWhere(filter),
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            include: {
                user: {
                    select: {
                        cid: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
            },
        })
    ]);
};

const getWhere = (filter?: GridFilterItem): Prisma.StaffingRequestWhereInput => {
    if (!filter || filter.value === undefined || filter.value === '') {
        return {};
    }
    switch (filter.field) {
        case 'user':
            return {
                user: userSearchWhere(filter),
            };
        case 'cid':
            return {
                user: {
                    cid: stringFilter(filter),
                }
            };
        case 'email':
            return {
                user: {
                    email: stringFilter(filter),
                }
            };
        case 'name':
            return {
                name: stringFilter(filter),
            };
        default:
            return {};
    }
};
