'use server';

import prisma from '@/lib/db';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { log } from "@/actions/lib/log";
import {TmiCategory, EventTmi} from '@/generated/prisma/client';
import {getSession, isEventStaff, verifyPermission} from '@/lib/permissions';

const isTmiCategory = (category: string): category is TmiCategory => Object.values(TmiCategory).includes(category as TmiCategory);

async function getTmiSession() {
    const session = await getSession();
    if (!session?.user) return { error: 'You must be logged in to perform this action' };
    if (!isEventStaff(session.user)) return { error: 'You do not have permission to perform this action' };
    return { session };
}

export const fetchTmis = async (eventId: string): Promise<EventTmi[]> => {
    await verifyPermission(isEventStaff);

    const tmis = await prisma.eventTmi.findMany({
        where: { eventId },
        orderBy: { createdAt: 'asc' },
    });

    return tmis;
};


export const addTmi = async (eventId: string, formData: FormData, admin?: boolean) => {
    const { session, error } = await getTmiSession();
    if (!session) return { errors: [{ message: error }] };

    const text = (formData.get('text') as string) || '';
    const categoryRaw = (formData.get('category') as string) || 'LOCAL';
    if (!text.trim()) return { errors: [{ message: 'TMI cannot be empty' }] };
    if (!isTmiCategory(categoryRaw)) return { errors: [{ message: 'Invalid TMI category' }] };

    const category = categoryRaw;

    try {
        const created = await prisma.eventTmi.create({
            data: {
                eventId,
                text: text.trim(),
                category,
                createdBy: session.user.id,
            },
        });

        after(async () => await log('CREATE', 'EVENT', `Added TMI to event ${eventId}`));
        revalidatePath(`/events/admin/events/${eventId}/manager`);

        return { tmi: created };
    } catch (err) {
        console.error('addTmi error', err);
        return { errors: [{ message: 'Failed to add TMI' }] };
    }
};

export const updateTmi = async (tmiId: string, formData: FormData, admin?: boolean) => {
    const { session, error } = await getTmiSession();
    if (!session) return { errors: [{ message: error }] };

    const text = (formData.get('text') as string) || '';
    const categoryRaw = (formData.get('category') as string) || '';
    if (!text.trim()) return { errors: [{ message: 'TMI cannot be empty' }] };
    if (!isTmiCategory(categoryRaw)) return { errors: [{ message: 'Invalid TMI category' }] };

    try {
        const updated = await prisma.eventTmi.update({
            where: { id: tmiId },
            data: {
                text: text.trim(),
                category: categoryRaw,
            },
        });

        after(async () => await log('UPDATE', 'EVENT', `Updated TMI ${tmiId}`));
        revalidatePath(`/events/admin/events/${updated.eventId}/manager`);

        return { tmi: updated };
    } catch (err) {
        console.error('updateTmi error', err);
        return { errors: [{ message: 'Failed to update TMI' }] };
    }
};

export const deleteTmi = async (tmiId: string, admin?: boolean) => {
    const { session, error } = await getTmiSession();
    if (!session) return { errors: [{ message: error }] };

    try {
        const deleted = await prisma.eventTmi.delete({
            where: { id: tmiId },
        });

        after(async () => await log('DELETE', 'EVENT', `Deleted TMI ${tmiId}`));
        revalidatePath(`/events/admin/events/${deleted.eventId}/manager`);

        return { tmi: deleted };
    } catch (err) {
        console.error('deleteTmi error', err);
        return { errors: [{ message: 'Failed to delete TMI' }] };
    }
};
