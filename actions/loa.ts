'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {after} from "next/server";
import {sendLoaApprovedEmail, sendLoaDeletedEmail, sendLoaDeniedEmail,} from "@/actions/mail/loa";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {LOAStatus, Prisma} from "@/generated/prisma/client";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {sortOrderBy, userSearchWhere} from "@/lib/dataGrid";

const MIN_LOA_DAYS = 7;

const loaZ = z.object({
    loaId: z.string().optional(),
    start: z.date({
        error: (issue) => issue.input === undefined ? "You must select a start date." : undefined
    }),
    end: z.date({
        error: (issue) => issue.input === undefined ? "You must select an end date." : undefined
    }),
    reason: z.string().min(1, "Reason is required"),
}).refine(({start, end}) => end.getTime() - start.getTime() >= MIN_LOA_DAYS * 24 * 60 * 60 * 1000, {
    error: "End date must be at least 7 days after start date.",
    path: ['end'],
});

export const createOrUpdateLoa = async (formData: FormData) => {
    const session = await verifyPermission((user) => !user.noRequestLoas);

    const result = loaZ.safeParse({
        loaId: formData.get("id") as string || undefined,
        start: new Date(formData.get("start") as string),
        end: new Date(formData.get("end") as string),
        reason: formData.get("reason") as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const {loaId, start, end, reason} = result.data;

    if (loaId) {
        const loa = await prisma.lOA.update({
            where: {
                id: loaId,
                userId: session.user.id,
            },
            data: {
                start,
                end,
                reason,
                status: "PENDING",
            },
        });

        after(() => log("UPDATE", "LOA", `User ${session.user.firstName} ${session.user.lastName} updated LOA request`));
        revalidatePath("/profile", "layout");
        return {loa};
    }

    const activeLoa = await prisma.lOA.findFirst({
        where: {
            userId: session.user.id,
            status: {
                not: "INACTIVE",
            },
        },
        select: {
            id: true,
        },
    });

    if (activeLoa) {
        return {errors: [{message: "You already have an active LOA."}]};
    }

    const loa = await prisma.lOA.create({
        data: {
            start,
            end,
            reason,
            userId: session.user.id,
            status: "PENDING",
        },
    });

    after(() => log("CREATE", "LOA", `User ${session.user.firstName} ${session.user.lastName} requested LOA`));
    revalidatePath("/profile", "layout");
    return {loa};
}

export const deleteLoa = async (loaId: string) => {
    const session = await verifyPermission();

    const oldLoa = await prisma.lOA.findUniqueOrThrow({
        where: {
            id: loaId,
        },
        select: {
            userId: true,
            status: true,
        },
    });

    // users can only delete their own LOA, staff can delete any LOA
    if (oldLoa.userId !== session.user.id && !isStaff(session.user)) {
        throw new Error('You do not have permission to perform this action.');
    }

    if (oldLoa.status === "INACTIVE") {
        return;
    }

    const {user} = await prisma.lOA.update({
        data: {
            status: "INACTIVE",
        },
        where: {
            id: loaId,
        },
        select: {
            user: true,
        },
    });

    after(async () => {
        await Promise.all([
            sendLoaDeletedEmail(user as User),
            log("DELETE", "LOA", `LOA request for ${user.firstName} ${user.lastName} (${user.cid}) deleted (inactive).`),
        ]).catch(console.error);
    });

    revalidatePath("/admin/loas", "layout");
    revalidatePath("/profile", "layout");
}

// staff decide on pending LOAs only
const decideLoa = async (loaId: string, status: "APPROVED" | "DENIED") => {
    await verifyPermission(isStaff);

    const {count} = await prisma.lOA.updateMany({
        where: {
            id: loaId,
            status: "PENDING",
        },
        data: {
            status,
        },
    });

    if (count === 0) {
        return {errors: [{message: "This LOA is not pending anymore."}]};
    }

    const {user, ...loa} = await prisma.lOA.findUniqueOrThrow({
        where: {
            id: loaId,
        },
        include: {
            user: true,
        },
    });

    after(async () => {
        await Promise.all([
            status === "APPROVED" ? sendLoaApprovedEmail(user as User, loa) : sendLoaDeniedEmail(user as User, loa),
            log("UPDATE", "LOA", `LOA request for ${user.firstName} ${user.lastName} (${user.cid}) ${status === "APPROVED" ? 'approved' : 'denied'}`),
        ]).catch(console.error);
    });

    revalidatePath("/admin/loas", "layout");
    revalidatePath("/profile", "layout");
    return {loa};
}

export const approveLoa = async (loaId: string) => decideLoa(loaId, "APPROVED");

export const denyLoa = async (loaId: string) => decideLoa(loaId, "DENIED");

export const fetchLoas = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isStaff);

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.lOA.count({
            where,
        }),
        prisma.lOA.findMany({
            orderBy: sortOrderBy(sort, ['start', 'end', 'status']),
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
            include: {
                user: {
                    select: {
                        cid: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        })
    ]);
}

const getWhere = (filter?: GridFilterItem): Prisma.LOAWhereInput => {
    if (!filter?.value) {
        return {};
    }
    switch (filter.field) {
        case 'user':
            return {
                user: userSearchWhere(filter),
            };
        case 'status':
            return {
                status: filter.value as LOAStatus,
            };
        default:
            return {};
    }
};
