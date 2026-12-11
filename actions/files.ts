'use server';

import {UTApi} from "uploadthing/server";
import {z} from "zod";
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {OrderItem} from "@/components/Order/OrderList";
import {HighlightColorType} from "@/generated/prisma/client";
import {after} from "next/server";
import {isStaff, verifyPermission} from "@/lib/permissions";

const ut = new UTApi();

export const createOrUpdateFileCategory = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const fileCategoryZ = z.object({
        id: z.string().optional(),
        name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
    });

    const result = fileCategoryZ.safeParse({
        id: formData.get('id') as string,
        name: formData.get('name') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const fileCategory = await prisma.fileCategory.upsert({
        where: {id: result.data.id || ''},
        update: {
            name: result.data.name,
        },
        create: {
            name: result.data.name,
        },
    });

    if (result.data.id) {
        await log("UPDATE", "FILE_CATEGORY", `Updated file category ${fileCategory.name}`);
    } else {
        await log("CREATE", "FILE_CATEGORY", `Created file category ${fileCategory.name}`);
    }

    revalidatePath('/admin/files');
    return {fileCategory}
}

export const updateFileCategoryOrder = async (order: OrderItem[]) => {
    await verifyPermission(isStaff);

    await prisma.$transaction(order.map((item) => prisma.fileCategory.update({
        where: {id: item.id},
        data: {
            order: item.order,
        },
    })));

    after(() => log("UPDATE", "FILE_CATEGORY", `Updated file category order`));

    revalidatePath('/admin/files', 'layout');
    revalidatePath('/publications/downloads');
}

export const deleteFileCategory = async (id: string) => {
    await verifyPermission(isStaff);

    const fileCategory = await prisma.fileCategory.findUnique({
        where: {id},
        include: {
            files: {
                select: {
                    key: true,
                },
            },
        },
    });

    if (!fileCategory) {
        return;
    }

    // the files are deleted with their category
    await prisma.fileCategory.delete({
        where: {id},
    });

    after(async () => {
        if (fileCategory.files.length > 0) {
            await ut.deleteFiles(fileCategory.files.map((file) => file.key)).catch(console.error);
        }
        await log("DELETE", "FILE_CATEGORY", `Deleted file category ${fileCategory.name}`);
    });

    revalidatePath('/admin/files', 'layout');
    revalidatePath('/publications/downloads');
}

export const createOrUpdateFile = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const fileZ = z.object({
        categoryId: z.string(),
        id: z.string().optional(),
        name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
        alias: z.string().optional(),
        isGoap: z.boolean().optional(),
        isTrainingOrder: z.boolean().optional(),
        description: z.string().max(255, 'Description is too long'),
        highlightColor: z.string().min(1, "Highlight color is required"),
    });

    const result = fileZ.safeParse({
        categoryId: formData.get('categoryId') as string,
        id: formData.get('id') as string,
        name: formData.get('name') as string,
        alias: formData.get('alias') as string,
        isGoap: formData.get('isGoap') === 'on',
        isTrainingOrder: formData.get('isTrainingOrder') === 'on',
        description: formData.get('description') as string,
        highlightColor: formData.get('highlightColor') as string
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const [fileExists, aliasExists] = await Promise.all([
        result.data.id ? prisma.file.findUnique({
            where: {
                id: result.data.id,
            },
            select: {
                key: true,
            },
        }) : null,
        result.data.alias ? prisma.file.findUnique({
            where: {
                alias: result.data.alias,
            },
            select: {
                id: true,
            },
        }) : null,
    ]);

    if (aliasExists && aliasExists.id !== result.data.id) {
        return {errors: [{message: "Alias must be unique"}]};
    }

    const inputFile = formData.get('file') as File | null;
    let fileKey = fileExists?.key || '';

    if (inputFile && inputFile.size > 0) {
        const res = await ut.uploadFiles(inputFile);
        if (res.error) {
            console.error(res.error);
            return {errors: [{message: "Error saving file"}]};
        }
        fileKey = res.data.key;
    } else if (!fileExists) {
        return {errors: [{message: "File is required for new entries"}]};
    }

    const file = await prisma.file.upsert({
        where: {id: result.data.id || ''},
        update: {
            name: result.data.name,
            alias: result.data.alias || null,
            description: result.data.description,
            key: fileKey,
            updatedAt: new Date(),
            highlightColor: result.data.highlightColor as HighlightColorType,
            isGoap: result.data.isGoap || false,
            isTrainingOrder: result.data.isTrainingOrder || false,
        },
        create: {
            name: result.data.name,
            alias: result.data.alias || null,
            description: result.data.description,
            key: fileKey,
            category: {
                connect: {
                    id: result.data.categoryId,
                }
            },
            updatedAt: new Date(),
            highlightColor: result.data.highlightColor as HighlightColorType,
            isGoap: result.data.isGoap || false,
            isTrainingOrder: result.data.isTrainingOrder || false,
        },
    });

    after(async () => {
        // the old upload is only removed once the file points at the new one
        if (fileExists && fileExists.key !== fileKey) {
            await ut.deleteFiles(fileExists.key).catch(console.error);
        }
        await log(fileExists ? "UPDATE" : "CREATE", "FILE", `${fileExists ? 'Updated' : 'Created'} file ${file.name}`);
    });

    revalidatePath('/admin/files', 'layout');
    revalidatePath('/publications/downloads');
    revalidatePath(`/publications/${file.id}`);
    return {file}
}

export const updateFileOrder = async (categoryId: string, order: OrderItem[]) => {
    await verifyPermission(isStaff);

    const [category] = await prisma.$transaction([
        prisma.fileCategory.findUniqueOrThrow({
            where: {id: categoryId},
            select: {
                name: true,
            },
        }),
        ...order.map((item) => prisma.file.update({
            where: {
                id: item.id,
                categoryId,
            },
            data: {
                order: item.order,
            },
        })),
    ]);

    after(() => log("UPDATE", "FILE", `Updated file order for category ${category.name}`));

    revalidatePath('/admin/files', 'layout');
    revalidatePath('/publications/downloads');
}

export const deleteFile = async (id: string) => {
    await verifyPermission(isStaff);

    const file = await prisma.file.delete({
        where: {id},
    }).catch(() => null);

    if (!file) {
        return;
    }

    after(async () => {
        await ut.deleteFiles(file.key).catch(console.error);
        await log("DELETE", "FILE", `Deleted file ${file.name}`);
    });

    revalidatePath('/admin/files', 'layout');
    revalidatePath('/publications/downloads');
}

export const fetchAdminDocs = async () => {
    await verifyPermission();

    const [goap, trainingOrder] = await Promise.all([
        prisma.file.findFirst({
            where: {
                isGoap: true,
            },
            select: {
                key: true,
            },
        }),
        prisma.file.findFirst({
            where: {
                isTrainingOrder: true,
            },
            select: {
                key: true,
            },
        }),
    ]);

    return {
        goap: goap?.key,
        trainingOrder: trainingOrder?.key,
    }
}

export const fetchOnboardingFiles = async () => {
    await verifyPermission();

    return prisma.fileCategory.findMany({
        include: {
            files: {
                select: {
                    name: true,
                    key: true,
                    order: true,
                },
                orderBy: {
                    order: 'asc',
                },
            },
        },
        orderBy: {
            order: 'asc',
        },
    });
}