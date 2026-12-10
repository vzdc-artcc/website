'use server';

import prisma from "@/lib/db";
import {getServerSession} from "next-auth";
import {authOptions} from "@/auth/auth";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {Event} from "@/generated/prisma/client";

export const saveOpsPlan = async (event: Event, formData: FormData, admin?: boolean) => {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
        return { errors: [{ message: 'You must be logged in to perform this action' }] };
    }

    const allowed = session.user.roles.includes('STAFF') || session.user.roles.includes('EVENT_STAFF');
    if (!allowed) {
        return { errors: [{ message: 'You do not have permission to perform this action' }] };
    }

    const raw = (formData.get('featuredFieldConfigs') as string) || '{}';
    const rawPlannerId = String(formData.get('userId') || '').trim();

    let parsed: Record<string, any> = {};
    try {
        parsed = raw ? JSON.parse(raw) : {};
        parsed = Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k.toUpperCase(), v]));
    } catch (err) {
        return { errors: [{ message: 'Invalid featured field configuration format (must be valid JSON).' }] };
    }

    try {
        const updateData: any = {
            featuredFieldConfigs: parsed,
        };
        updateData.opsPlannerId = rawPlannerId || null;

        const updated = await prisma.event.update({
            where: { id: event.id },
            data: updateData,
        });

        after(async () => {
            await log("UPDATE", "EVENT", `Updated OPS plan for event ${event.name}.`);
        });

        try {
            const { revalidatePath } = await import("next/cache");
            revalidatePath(`/events/admin/events/${event.id}/manager`);
            revalidatePath(`/events/${event.id}/ops`);
        } catch (e) {
        }

        return { event: updated };
    } catch (err) {
        console.error("saveOpsPlan error:", err);
        return { errors: [{ message: 'Failed to save OPS Plan.' }] };
    }
}

