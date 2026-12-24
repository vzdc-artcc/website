'use server';

import {User} from "@/types/auth";
import prisma from "@/lib/db";
import {
    sendInstructorOtsAssignedNotificationEmail,
    sendInstructorOtsUnassignedNotificationEmail,
    sendOtsRecDeletedEmail,
    sendStudentOtsAssignedNotificationEmail,
    sendStudentOtsRecNotificationEmail,
    sendStudentOtsUnassignedNotificationEmail
} from "@/actions/mail/training";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {isTaOrWm, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {after} from "next/server";
import {z} from "zod";

const otsRecZ = z.object({
    studentId: z.string().min(1, "Student is required"),
    notes: z.string().trim().min(1, "Notes are required"),
});

const revalidateOtsPaths = () => {
    revalidatePath('/training/ots');
    revalidatePath('/training/your-students');
}

export const assignOts = async (id: string, instructorId?: string) => {
    await verifyPermission(isTaOrWm);

    const [instructor, oldRec] = await Promise.all([
        instructorId ? prisma.user.findUniqueOrThrow({
            where: {
                id: instructorId,
                roles: {
                    has: 'INSTRUCTOR',
                },
            },
        }) : null,
        prisma.otsRecommendation.findUniqueOrThrow({
            where: {id},
            select: {
                assignedInstructor: true,
            },
        }),
    ]);

    const rec = await prisma.otsRecommendation.update({
        data: {
            assignedInstructorId: instructor?.id || null,
        },
        where: {id},
        include: {
            student: true,
        },
    });

    revalidateOtsPaths();

    const student = rec.student as User;
    const oldInstructor = oldRec.assignedInstructor as User | null;

    if (!instructor) {
        await log("UPDATE", "OTS_RECOMMENDATION", `Unassigned OTS Recommendation for ${rec.student.fullName}`);
        after(() => Promise.all([
            sendStudentOtsUnassignedNotificationEmail(student),
            oldInstructor && sendInstructorOtsUnassignedNotificationEmail(student, oldInstructor),
        ]).catch(console.error));
        return;
    }

    await log("UPDATE", "OTS_RECOMMENDATION", `Assigned OTS Recommendation for ${rec.student.fullName} to instructor ${instructor.fullName}`);
    after(() => Promise.all([
        sendStudentOtsAssignedNotificationEmail(student, instructor as User),
        sendInstructorOtsAssignedNotificationEmail(student, instructor as User),
        oldInstructor && oldInstructor.id !== instructor.id && sendInstructorOtsUnassignedNotificationEmail(student, oldInstructor),
    ]).catch(console.error));
}

export const manualCreateOtsRec = async (studentId: string, notes: string) => {
    await verifyPermission(isTrainingStaff);

    const result = otsRecZ.safeParse({studentId, notes});

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const rec = await prisma.otsRecommendation.create({
        data: result.data,
        include: {
            student: true,
        },
    });

    await log("CREATE", "OTS_RECOMMENDATION", `Manually created OTS Recommendation for ${rec.student.fullName}`);
    after(() => sendStudentOtsRecNotificationEmail(rec.student as User, rec).catch(console.error));
    revalidateOtsPaths();

    return {};
}

export const deleteOtsRec = async (id: string) => {
    await verifyPermission(isTaOrWm);

    const rec = await prisma.otsRecommendation.delete({
        where: {id},
        include: {
            student: true,
            assignedInstructor: true,
        },
    });

    revalidateOtsPaths();
    await log("DELETE", "OTS_RECOMMENDATION", `Deleted OTS Recommendation for ${rec.student.fullName}`);
    after(() => sendOtsRecDeletedEmail(rec.student as User, (rec.assignedInstructor as User | null) || undefined).catch(console.error));
}
