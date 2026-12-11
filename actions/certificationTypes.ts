'use server';

import {CertificationOption} from "@/generated/prisma/client";
import {after} from "next/server";
import {z} from "zod";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {OrderItem} from "@/components/Order/OrderList";
import {isStaff, verifyPermission} from "@/lib/permissions";

export const createOrUpdateCertificationType = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const certificationTypeZ = z.object({
        id: z.string().optional(),
        name: z.string().min(1, "Name is required").max(20, "Name cannot be longer than 20 characters"),
        // order: z.number().int("Order must be a whole number"),
        canSoloCert: z.boolean(),
        autoAssignUnrestricted: z.boolean(),
        certificationOptions: z.array(z.enum(CertificationOption)),
    });

    const result = certificationTypeZ.safeParse({
        id: formData.get('id'),
        name: formData.get('name'),
        // order: parseInt(formData.get('order') as string),
        canSoloCert: formData.get('canSoloCert') === 'on',
        autoAssignUnrestricted: formData.get('autoAssignUnrestricted') === 'on',
        certificationOptions: ((formData.get('certificationOptions') as string) || '').split(',').filter((option) => !!option),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const oldLessonRosterChanges = result.data.id ? await prisma.lessonRosterChange.findMany({
        where: {
            certificationTypeId: result.data.id,
            certificationOption: {
                notIn: result.data.certificationOptions,
            },
        },
        select: {
            lesson: {
                select: {
                    identifier: true,
                },
            },
        },
    }) : [];

    if (oldLessonRosterChanges.length > 0) {
        return {errors: [{message: `Cannot update certification type because there are invalid certification options on the following lessons: ${oldLessonRosterChanges.map((change) => change.lesson.identifier).join(', ')}.  Fix these conflicts and then submit your update.`}]};
    }

    const certificationType = await prisma.certificationType.upsert({
        create: {
            name: result.data.name,
            order: 0,
            canSoloCert: result.data.canSoloCert,
            autoAssignUnrestricted: result.data.autoAssignUnrestricted,
            certificationOptions: result.data.certificationOptions,
        },
        update: {
            name: result.data.name,
            canSoloCert: result.data.canSoloCert,
            autoAssignUnrestricted: result.data.autoAssignUnrestricted,
            certificationOptions: result.data.certificationOptions,
        },
        where: {
            id: result.data.id || '',
        },
    });

    after(() => log(result.data.id ? 'UPDATE' : 'CREATE', 'CERTIFICATION_TYPE', `Saved certification type ${certificationType.name}`));

    revalidateCertificationTypes();
    return {certificationType};
}

// certification types are shown on the controller pages and the roster
const revalidateCertificationTypes = () => {
    revalidatePath('/admin/certification-types', 'layout');
    revalidatePath('/admin/controller', 'layout');
    revalidatePath('/training/controller', 'layout');
    revalidatePath('/controllers/roster', 'layout');
}

export const updateCertificationTypeOrder = async (items: OrderItem[]) => {
    await verifyPermission(isStaff);

    await prisma.$transaction(items.map((item) => prisma.certificationType.update({
        data: {
            order: item.order,
        },
        where: {
            id: item.id,
        },
    })));

    after(() => log('UPDATE', 'CERTIFICATION_TYPE', 'Updated certification type order'));
    revalidateCertificationTypes();
}

export const deleteCertificationType = async (id: string) => {
    await verifyPermission(isStaff);

    const data = await prisma.certificationType.delete({
        where: {
            id,
        },
    });

    after(() => log('DELETE', 'CERTIFICATION_TYPE', `Deleted certification type ${data.name}`));
    revalidateCertificationTypes();
}
