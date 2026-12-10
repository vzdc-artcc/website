'use server';

import {getServerSession, User} from "next-auth";
import {authOptions} from "@/auth/auth";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {writeDossier} from "@/actions/dossier";
import {log} from "@/actions/lib/log";
import {after} from "next/server";
import {isStaff, verifyPermission} from "@/lib/permissions";
import {refreshAccountData as refreshUserAccountData} from "@/lib/user";

export const updateOperatingInitials = async (user: User, initials: string,) => {
    await verifyPermission(isStaff);

    const existing = await prisma.user.findFirst({
        where: {
            operatingInitials: initials,
        },
    });

    if (existing) {
        return "These operating initials are already in use.";
    }

    await prisma.user.update({
        data: {
            operatingInitials: initials,
        },
        where: {
            id: user.id,
        }
    });

    after(async () => {
        await log("UPDATE", "USER_SETTINGS", `User operating initials updated to ${initials} for ${user.firstName} ${user.lastName} (${user.cid})`,);
    });

    revalidatePath('/admin/oi-matrix');
}

export const updateSettings = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const session = await getServerSession(authOptions);

    if (!session || !session.user) return;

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
        dossier: z.string().min(1, "Invalid dossier"),
    });

    const result = settingsZ.parse({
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

    const user = await prisma.user.update({
        data: {
            noRequestLoas: result.noRequestLoas,
            noEventSignup: result.noEventSignup,
            noEditProfile: result.noEditProfile,
            noRequestTrainingAssignments: result.noRequestTrainingAssignments,
            noRequestTrainerRelease: result.noRequestTrainerRelease,
            excludedFromVatusaRosterUpdate: result.excludedFromVatusaRosterUpdate,
            noForceProgressionFinish: result.noForceProgressionFinish,
            hiddenFromRoster: result.hiddenFromRoster,
        },
        where: {
            id: result.id,
        }
    });

    await writeDossier(result.dossier, user.cid);

    await log("UPDATE", "USER_SETTINGS", `User settings updated for ${user.firstName} ${user.lastName} (${user.cid})`,);

    revalidatePath('/', "layout");
    return null;
}

export const refreshAccountData = async (user: User, silent?: boolean,) => {
    // users can only refresh their own account, so the session user is used instead of the one sent by the client
    const session = await verifyPermission((sessionUser) => sessionUser.id === user.id);

    return refreshUserAccountData(session.user, silent);
}
