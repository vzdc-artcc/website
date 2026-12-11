'use server';

import {OrderItem} from "@/components/Order/OrderList";
import prisma from "@/lib/db";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {isStaff, verifyPermission} from "@/lib/permissions";

const criteriaZ = z.object({
    id: z.string().optional(),
    categoryId: z.string(),
    name: z.string().min(1, "Name must be at least 1 character"),
});

const categoryInclude = {
    category: {
        select: {
            name: true,
            templateId: true,
        },
    },
};

export const createOrUpdateCriteria = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = criteriaZ.safeParse({
        id: formData.get("id") as string,
        categoryId: formData.get("categoryId") as string,
        name: formData.get("name") as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const criteria = await prisma.performanceIndicatorCriteria.upsert({
        where: {
            id: result.data.id || '',
        },
        create: {
            name: result.data.name,
            categoryId: result.data.categoryId,
        },
        update: {
            name: result.data.name,
        },
        include: categoryInclude,
    });

    revalidatePath(`/training/indicators/${criteria.category.templateId}`);

    after(async () => {
        if (result.data.id) {
            await log("UPDATE", "PERFORMANCE_INDICATOR_CRITERIA", `Updated criteria ${criteria.name} in category ${criteria.category.name}`);
        } else {
            await log("CREATE", "PERFORMANCE_INDICATOR_CRITERIA", `Created criteria ${criteria.name} in category ${criteria.category.name}`);
        }
    });

    return {criteria};
}

export const updateCriteriaOrder = async (categoryId: string, order: OrderItem[]) => {
    await verifyPermission(isStaff);

    const [category] = await prisma.$transaction([
        prisma.performanceIndicatorCriteriaCategory.findUniqueOrThrow({
            where: {
                id: categoryId,
            },
            select: {
                name: true,
                templateId: true,
            },
        }),
        ...order.map((item) => prisma.performanceIndicatorCriteria.update({
            where: {
                id: item.id,
                categoryId,
            },
            data: {
                order: item.order,
            },
        })),
    ]);

    revalidatePath(`/training/indicators/${category.templateId}`, 'layout');

    after(async () => {
        await log("UPDATE", "PERFORMANCE_INDICATOR_CRITERIA", `Updated criteria order in category ${category.name}`);
    });
}

export const deletePerformanceIndicatorCriteria = async (id: string) => {
    await verifyPermission(isStaff);

    const criteria = await prisma.performanceIndicatorCriteria.delete({
        where: {
            id,
        },
        include: categoryInclude,
    });

    revalidatePath(`/training/indicators/${criteria.category.templateId}`);

    after(async () => {
        await log("DELETE", "PERFORMANCE_INDICATOR_CRITERIA", `Deleted criteria ${criteria.name} in category ${criteria.category.name}`);
    });

    return {criteria};
}
