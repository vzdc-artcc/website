'use server';

import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {writeDossier} from "@/actions/dossier";
import {log} from "@/actions/lib/log";
import {after} from "next/server";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {refreshAccountData as refreshUserAccountData} from "@/lib/user";

export const updateOperatingInitials = async (userId: string, initials: string,) => {
    await verifyPermission(isStaff);

    const result = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Operating initials must be two letters.").safeParse(initials);
    if (!result.success) {
        return result.error.issues[0].message;
    }

    const existing = await prisma.user.findFirst({
        where: {
            operatingInitials: result.data,
        },
        select: {
            id: true,
        },
    });

    if (existing) {
        return "These operating initials are already in use.";
    }

    const user = await prisma.user.update({
        data: {
            operatingInitials: result.data,
        },
        where: {
            id: userId,
        }
    });

    after(() => log("UPDATE", "USER_SETTINGS", `User operating initials updated to ${result.data} for ${user.firstName} ${user.lastName} (${user.cid})`,));

    revalidatePath('/admin/oi-matrix');
    revalidatePath('/controllers/roster', 'layout');
}

const settingsZ = z.object({
    id: z.string().min(1, "Invalid ID"),
    noRequestLoas: z.boolean(),
    noEventSignup: z.boolean(),
    noEditProfile: z.boolean(),
    noRequestTrainingAssignments: z.boolean(),
    noRequestTrainerRelease: z.boolean(),
    noForceProgressionFinish: z.boolean(),
    excludedFromVatusaRosterUpdate: z.boolean(),
    hiddenFromRoster: z.boolean(),
    dossier: z.string().trim().min(1, "Dossier entry is required"),
});

export const updateSettings = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = settingsZ.safeParse({
        id: formData.get("id") as string,
        noRequestLoas: formData.get("allowedLoas") !== "on",
        noEventSignup: formData.get("allowedEventSignup") !== "on",
        noEditProfile: formData.get("allowedEditProfile") !== "on",
        noRequestTrainingAssignments: formData.get("allowedTrainingRequests") !== "on",
        noForceProgressionFinish: formData.get("allowedForceProgressionFinish") !== "on",
        noRequestTrainerRelease: formData.get("allowedTrainerRelease") !== "on",
        excludedFromVatusaRosterUpdate: formData.get("excludedRosterUpdate") === "on",
        hiddenFromRoster: formData.get("hiddenFromRoster") === "on",
        dossier: formData.get("dossier") as string,
    });

    if (!result.success) {
        return result.error.issues.map((issue) => issue.message).join('. ');
    }

    const {id, dossier, ...settings} = result.data;

    const user = await prisma.user.update({
        data: settings,
        where: {
            id,
        }
    });

    await writeDossier(dossier, user.cid);
    after(() => log("UPDATE", "USER_SETTINGS", `User settings updated for ${user.firstName} ${user.lastName} (${user.cid})`,));

    revalidatePath(`/admin/controller/${user.cid}`);
    revalidatePath(`/training/controller/${user.cid}`);
    revalidatePath('/controllers/roster', 'layout');
    return null;
}

// users can only refresh their own account
export const refreshAccountData = async (silent?: boolean,) => {
    const session = await verifyPermission();

    return refreshUserAccountData(session.user, silent);
}
