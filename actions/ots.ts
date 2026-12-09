'use server';

import {User} from "next-auth";
import prisma from "@/lib/db";
import {
    sendInstructorOtsAssignedNotificationEmail,
    sendInstructorOtsUnassignedNotificationEmail,
    sendOtsRecDeletedEmail,
    sendStudentOtsAssignedNotificationEmail,
    sendStudentOtsRecNotificationEmail,
    sendStudentOtsUnassignedNotificationEmail
} from "@/actions/mail/training";
import {log} from "@/actions/log";
import {revalidatePath} from "next/cache";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

const canModify = (user: User) => user.staffPositions.includes("TA") || user.staffPositions.includes("WM");

export const assignOts = async (id: string, instructor?: User) => {
    await verifyPermission(canModify);

    if (instructor) {
        instructor = await prisma.user.findUniqueOrThrow({
            where: {
                id: instructor.id,
            },
        }) as User;
    }

    const oldRec = await prisma.otsRecommendation.findUnique({
        where: {id},
        include: {
            student: true,
            assignedInstructor: true,
        },
    });

    const rec = await prisma.otsRecommendation.update({
        data: {
            assignedInstructorId: instructor?.id || null,
        },
        where: {id},
        include: {
            student: true,
        },
    });

    revalidatePath('/training/ots');
    if (!instructor) {
        await log("UPDATE", "OTS_RECOMMENDATION", `Unassigned OTS Recommendation for ${rec.student.fullName}`);
        sendStudentOtsUnassignedNotificationEmail(rec.student as User).then();
        if (oldRec?.assignedInstructorId) {
            sendInstructorOtsUnassignedNotificationEmail(rec.student as User, oldRec.assignedInstructor as User).then();
        }
        return;
    }

    await log("UPDATE", "OTS_RECOMMENDATION", `Assigned OTS Recommendation for ${rec.student.fullName} to instructor ${instructor.fullName}`);
    sendStudentOtsAssignedNotificationEmail(rec.student as User, instructor).then();
    sendInstructorOtsAssignedNotificationEmail(rec.student as User, instructor).then();
    if (oldRec?.assignedInstructorId && oldRec.assignedInstructorId !== instructor.id) {
        sendInstructorOtsUnassignedNotificationEmail(rec.student as User, oldRec.assignedInstructor as User).then();
    }
}

export const manualCreateOtsRec = async (student: User, notes: string) => {
    await verifyPermission(isTrainingStaff);

    student = await prisma.user.findUniqueOrThrow({
        where: {
            id: student.id,
        },
    }) as User;

    const rec = await prisma.otsRecommendation.create({
        data: {
            studentId: student.id,
            notes,
        },
    });

    await log("CREATE", "OTS_RECOMMENDATION", `Manually created OTS Recommendation for ${student.fullName}`);
    sendStudentOtsRecNotificationEmail(student, rec).then();
    revalidatePath('/training/ots');
}

export const deleteOtsRec = async (id: string) => {
    await verifyPermission(canModify);

    const rec = await prisma.otsRecommendation.delete({
        where: {id},
        include: {
            student: true,
        },
    });

    revalidatePath('/training/ots');
    await log("DELETE", "OTS_RECOMMENDATION", `Deleted OTS Recommendation for ${rec.student.fullName}`);
    sendOtsRecDeletedEmail(rec.student as User).then();
}