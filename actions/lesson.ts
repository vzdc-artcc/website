'use server';
import prisma from "@/lib/db";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {Prisma} from "@/generated/prisma/client";
import {after} from "next/server";
import {isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {stringFilter} from "@/lib/dataGrid";

export const deleteLesson = async (id: string) => {
    await verifyPermission(isStaff);

    const lesson = await prisma.lesson.delete({
        where: {id}
    });

    await log("DELETE", "LESSON", `Deleted lesson ${lesson.identifier} - ${lesson.name}`);
    revalidatePath("/training/lessons");
}

const lessonZ = z.object({
    identifier: z.string(),
    name: z.string(),
    duration: z.number().min(10, "Duration must be at least 10 minutes"),
    location: z.number().min(0).max(2),
    facility: z.string(),
    position: z.string(),
    description: z.string(),
    traineePreparation: z.string(),
    fig: z.string().optional(),
    instructorOnly: z.boolean(),
    notifyInstructorOnPass: z.boolean(),
    releaseRequestOnPass: z.boolean(),
    lessonId: z.string().optional(),
});

export const createOrUpdateLessonDetails = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = lessonZ.safeParse({
        identifier: formData.get("identifier") as string,
        name: formData.get("name") as string,
        duration: parseInt(formData.get("duration") as string),
        location: parseInt(formData.get("location") as string),
        facility: formData.get("facility") as string,
        position: formData.get("position") as string,
        description: formData.get("description") as string,
        traineePreparation: formData.get("traineePreparation") as string,
        fig: formData.get("fig") as string,
        instructorOnly: formData.get("instructorOnly") === "on",
        notifyInstructorOnPass: formData.get("notifyInstructorOnPass") === "on",
        releaseRequestOnPass: formData.get("releaseRequestOnPass") === "on",
        lessonId: formData.get("lessonId") as string,
    });

    if (!result.success) {
        return {id: null, errors: result.error.issues};
    }

    const {lessonId, ...data} = result.data;
    const lessonData = {
        ...data,
        updatedAt: new Date(),
    };

    const lesson = lessonId ? await prisma.lesson.update({
        where: {id: lessonId},
        data: lessonData,
    }) : await prisma.lesson.create({
        data: lessonData,
    });

    await log(lessonId ? "UPDATE" : "CREATE", "LESSON", `${lessonId ? 'Updated' : 'Created'} lesson ${lesson.identifier} - ${lesson.name}`);

    revalidatePath(`/training/lessons/`, "layout");

    return {id: lesson.id, errors: null};
}

export const fetchLessons = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem) => {
    await verifyPermission(isTrainingStaff);

    const orderBy: Prisma.LessonOrderByWithRelationInput = {};
    if (sort.length > 0 && ['name', 'identifier', 'facility', 'position', 'instructorOnly', 'notifyInstructorOnPass'].includes(sort[0].field)) {
        orderBy[sort[0].field as keyof Prisma.LessonOrderByWithRelationInput] = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    const where = getWhere(filter);

    return prisma.$transaction([
        prisma.lesson.count({
            where,
        }),
        prisma.lesson.findMany({
            orderBy,
            where,
            select: {
                id: true,
                identifier: true,
                name: true,
                facility: true,
                position: true,
                instructorOnly: true,
                notifyInstructorOnPass: true,
            },
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        })
    ]);
};

export const fetchLessonFig = async (id: string) => {
    await verifyPermission(isTrainingStaff);

    const lesson = await prisma.lesson.findUnique({
        where: {id},
        select: {fig: true},
    });

    return lesson?.fig || null;
}

const getWhere = (filter?: GridFilterItem): Prisma.LessonWhereInput => {
    switch (filter?.field) {
        case 'name':
        case 'identifier':
        case 'facility':
        case 'position':
            return {
                [filter.field]: stringFilter(filter),
            };
        case 'instructorOnly':
        case 'notifyInstructorOnPass':
            return {
                [filter.field]: filter.value === 'true',
            };
        default:
            return {};
    }
};

export const updateLessonIndicator = async (lessonId: string, performanceIndicatorId?: string) => {
    await verifyPermission(isStaff);

    if (!performanceIndicatorId) {

        const lesson = await prisma.lesson.findUnique({
            where: {
                id: lessonId,
            },
            select: {
                name: true,
            },
        });

        await prisma.lessonPerformanceIndicator.deleteMany({
            where: {
                lessonId,
            },
        });

        revalidatePath(`/training/lessons/${lessonId}/edit`);

        after(async () => {
            await log("DELETE", "LESSON_PERFORMANCE_INDICATOR", `Removed for lesson ${lesson?.name}`);
        });

        return;
    }

    const lpi = await prisma.lessonPerformanceIndicator.upsert({
        where: {
            lessonId,
        },
        create: {
            lessonId,
            templateId: performanceIndicatorId,
        },
        update: {
            templateId: performanceIndicatorId,
        },
        include: {
            lesson: {
                select: {
                    identifier: true,
                },
            },
        },
    });

    revalidatePath(`/training/lessons/${lessonId}/edit`);

    after(async () => {
        await log("UPDATE", "LESSON_PERFORMANCE_INDICATOR", `Updated for lesson ${lpi.lesson.identifier}`);
    });

}