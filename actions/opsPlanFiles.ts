'use server';

import {UTApi} from 'uploadthing/server';
import {z} from 'zod';
import prisma from '@/lib/db';
import {log} from "@/actions/lib/log";
import {revalidatePath} from 'next/cache';
import {LogModel} from '@/generated/prisma/client';
import {after} from 'next/server';
import {getSession, isEventStaff} from '@/lib/permissions';

const ut = new UTApi();

const revalidateOpsPlanFiles = (eventId: string | null) => {
    if (eventId) {
        revalidatePath(`/events/${eventId}/ops`);
        revalidatePath(`/events/admin/events/${eventId}/manager`);
    }
    revalidatePath('/events/ops');
};

export const createOrUpdateOpsPlanFile = async (formData: FormData) => {
    const session = await getSession();

    if (!session?.user) {
        return { errors: [{ message: 'You must be logged in to perform this action' }] };
    }

    if (!isEventStaff(session.user)) {
        return { errors: [{ message: 'You do not have permission to perform this action' }] };
    }

    const schema = z.object({
        id: z.string().optional(),
        name: z.string().min(1, 'Name is required').max(250),
        description: z.string().optional(),
        eventId: z.string().optional(),
    });

    const parsed = schema.safeParse({
        id: formData.get('id') ? String(formData.get('id')) : undefined,
        name: formData.get('name') ? String(formData.get('name')) : '',
        description: formData.get('description') ? String(formData.get('description')) : undefined,
        eventId: formData.get('eventId') ? String(formData.get('eventId')) : undefined,
    });

    if (!parsed.success) {
        return {errors: parsed.error.issues};
    }

    const inputFile = formData.get('file') as File | null;
    const existing = parsed.data.id ? await prisma.opsPlanFile.findUnique({ where: { id: parsed.data.id }, select: { key: true } }) : null;

    let fileKey = existing?.key || '';

    if (inputFile && inputFile.size > 0) {
        const res = await ut.uploadFiles(inputFile);
        if (res.error) {
            console.error('UploadThing error', res.error);
            return { errors: [{ message: 'Failed to upload file' }] };
        }
        fileKey = res.data.key;
    } else if (!existing) {
        return { errors: [{ message: 'File is required for new entries' }] };
    }

    // upsert into DB
    const opsFile = await prisma.opsPlanFile.upsert({
        where: { id: parsed.data.id || '' },
        create: {
            name: parsed.data.name,
            description: parsed.data.description || null,
            key: fileKey,
            eventId: parsed.data.eventId || null,
            createdBy: session.user.id,
        },
        update: {
            name: parsed.data.name,
            description: parsed.data.description || null,
            key: fileKey,
            eventId: parsed.data.eventId || null,
            updatedAt: new Date(),
        },
    });

    // the previous upload is only removed once the row points at the new one
    after(async () => {
        if (existing?.key && existing.key !== fileKey) {
            await ut.deleteFiles(existing.key).catch((e) => console.warn('Failed to delete previous remote file', e));
        }
        await log(existing ? 'UPDATE' : 'CREATE', LogModel.OPS_PLAN_FILE, `${existing ? 'Updated' : 'Uploaded'} ops plan file ${opsFile.name}`);
    });

    revalidateOpsPlanFiles(opsFile.eventId);

    return { opsFile };
};

export const deleteOpsPlanFile = async (id: string) => {
    const session = await getSession();

    if (!session?.user) {
        return { error: 'You must be logged in to perform this action' };
    }

    if (!isEventStaff(session.user)) {
        return { error: 'You do not have permission to perform this action' };
    }

    const file = await prisma.opsPlanFile.delete({ where: { id } }).catch(() => null);
    if (!file) return { error: 'Not found' };

    after(async () => {
        await ut.deleteFiles(file.key).catch((e) => console.warn('Failed to delete remote file', e));
        await log('DELETE', LogModel.OPS_PLAN_FILE, `Deleted ops plan file ${file.name}`);
    });

    revalidateOpsPlanFiles(file.eventId);

    return { ok: true };
};

export const fetchOpsPlanFiles = async (eventId?: string) => {
    const session = await getSession();

    // files are public only on a published ops plan (/events/[id]/ops)
    if (!session?.user || !isEventStaff(session.user)) {
        const event = eventId ? await prisma.event.findUnique({ where: { id: eventId }, select: { opsPlanPublished: true, hidden: true, archived: true } }) : null;
        if (!event?.opsPlanPublished || event.hidden || event.archived) {
            return [];
        }
    }

    if (!eventId) {
        return prisma.opsPlanFile.findMany({ orderBy: { updatedAt: 'desc' } });
    }
    return prisma.opsPlanFile.findMany({
        where: {
            OR: [{ eventId }, { eventId: null }],
        },
        orderBy: { updatedAt: 'desc' },
    });
};
