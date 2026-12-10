'use server';

import {z} from "zod";
import {Filter} from "bad-words";
import {writeDossier} from "@/actions/dossier";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

const profileZ = z.object({
    preferredName: z.string().max(40, "Preferred name must not be over 40 characters").optional(),
    bio: z.string().max(400, "Bio must not be over 400 characters").optional(),
    operatingInitials: z.string().length(2, "Operating Initials must be 2 characters").toUpperCase().optional(),
    newEventNotifications: z.boolean(),
    timezone: z.string().min(1, "Timezone is required"),
});

export const updateCurrentProfile = async (userId: string, profile: z.input<typeof profileZ>) => {
    const session = await verifyPermission();

    // staff can edit any profile from the admin and training controller pages, users can only edit their own
    const admin = isTrainingStaff(session.user);

    if (!admin && (userId !== session.user.id || session.user.noEditProfile)) {
        return "You are not allowed to edit this profile.";
    }

    const result = profileZ.safeParse(profile);
    if (!result.success) {
        return result.error.issues.map((issue) => issue.message).join('.  ');
    }

    const {operatingInitials, ...data} = result.data;

    const user = await prisma.user.findUniqueOrThrow({
        where: {
            id: userId,
        },
        select: {
            cid: true,
        },
    });

    const filter = new Filter();
    if (filter.isProfane(data.preferredName || '') || filter.isProfane(data.bio || '')) {
        await writeDossier(userId !== session.user.id ?
                `Staff ${session.user.cid} attempted to force update profile with profanity in preferred name or bio.` :
                `Attempted to update profile with profanity in preferred name or bio.`,
            user.cid);
        return 'Please ensure your preferred name and bio do not contain any profanity.  This incident has been added to your dossier.';
    }

    // only staff can change operating initials
    if (admin && operatingInitials) {
        const existing = await prisma.user.findFirst({
            where: {
                id: {
                    not: userId,
                },
                operatingInitials,
            },
            select: {
                id: true,
            },
        });

        if (existing) {
            return "Operating Initials already in use.";
        }
    }

    await prisma.user.update({
        data: {
            ...data,
            operatingInitials: admin ? operatingInitials : undefined,
        },
        where: {
            id: userId,
        },
    });

    revalidatePath('/profile/overview');
    revalidatePath(`/admin/controller/${user.cid}`);
    revalidatePath(`/training/controller/${user.cid}`);
    revalidatePath('/controllers/roster', "layout");
}

export const updateTeamspeakUid = async (teamspeakUid: string) => {
    const session = await verifyPermission();

    const result = z.string().trim().safeParse(teamspeakUid);

    if (!result.success || result.data === (session.user.teamspeakUid || '')) {
        return;
    }

    await prisma.user.update({
        data: {
            teamspeakUid: result.data || null,
        },
        where: {
            id: session.user.id,
        },
    });

    revalidatePath('/profile/overview');
}