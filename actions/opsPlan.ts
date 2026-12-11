'use server';

import prisma from "@/lib/db";
import {after} from "next/server";
import {revalidatePath} from "next/cache";
import {log} from "@/actions/lib/log";
import {getSession, isEventStaff} from "@/lib/permissions";

export const saveOpsPlan = async (eventId: string, formData: FormData, admin?: boolean) => {
    const session = await getSession();
    if (!session?.user) {
        return { errors: [{ message: 'You must be logged in to perform this action' }] };
    }

    if (!isEventStaff(session.user)) {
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
            where: { id: eventId },
            data: updateData,
            select: { id: true, name: true },
        });

        after(async () => {
            await log("UPDATE", "EVENT", `Updated OPS plan for event ${updated.name}.`);
        });

        revalidatePath(`/events/admin/events/${eventId}/manager`);
        revalidatePath(`/events/${eventId}/ops`);

        return { event: updated };
    } catch (err) {
        console.error("saveOpsPlan error:", err);
        return { errors: [{ message: 'Failed to save OPS Plan.' }] };
    }
}

