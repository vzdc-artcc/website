'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {stringFilter} from "@/lib/dataGrid";

export const fetchPerformanceIndicators = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.PerformanceIndicatorTemplateOrderByWithRelationInput = {
        name: sort[0]?.field === 'name' && sort[0].sort === 'desc' ? 'desc' : 'asc',
    };

    const where: Prisma.PerformanceIndicatorTemplateWhereInput = filter?.field === 'name' ? {
        name: stringFilter(filter),
    } : {};

    return prisma.$transaction([
        prisma.performanceIndicatorTemplate.count({
            where,
        }),
        prisma.performanceIndicatorTemplate.findMany({
            orderBy,
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
}

const piZ = z.object({
    id: z.string().optional(),
    name: z.string().min(1, "Name is required"),
});

export const createOrUpdatePerformanceIndicator = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = piZ.safeParse({
        id: formData.get("id") as string,
        name: formData.get("name") as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const pi = await prisma.performanceIndicatorTemplate.upsert({
        where: {id: result.data.id || ''},
        update: {name: result.data.name},
        create: {name: result.data.name},
    });

    after(async () => {
        if (result.data.id) {
            await log("UPDATE", "PERFORMANCE_INDICATOR_TEMPLATE", `Updated performance indicator ${pi.name}`);
        } else {
            await log("CREATE", "PERFORMANCE_INDICATOR_TEMPLATE", `Created performance indicator ${pi.name}`);
        }
    });

    revalidatePath("/training/indicators");

    return {performanceIndicator: pi};
}

export const deletePerformanceIndicator = async (id: string) => {
    await verifyPermission(isStaff);

    const pi = await prisma.performanceIndicatorTemplate.delete({where: {id}});

    after(async () => {
        await log("DELETE", "PERFORMANCE_INDICATOR_TEMPLATE", `Deleted performance indicator ${pi.name}`);
    });

    revalidatePath("/training/indicators");

    return {performanceIndicator: pi};
}