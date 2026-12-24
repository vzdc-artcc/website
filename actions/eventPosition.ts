'use server';

import prisma from "@/lib/db";
import {Event, EventPosition} from "@/generated/prisma/client";
import {User} from "@/types/auth";
import {after} from "next/server";
import {z} from "zod";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {
    sendEventPositionEmail,
    sendEventPositionRemovalEmail,
    sendEventPositionRequestDeletedEmail
} from "./mail/event";
import {getSession, isEventStaff, isRostered, verifyPermission} from "@/lib/permissions";
import {getPositionTimeBounds} from "@/lib/event";
import {sendAllEmails} from "@/lib/email";

// the manager page, the event page and the ops plan all show the positions
const revalidateEvent = (eventId: string) => {
    revalidatePath(`/events/admin/events/${eventId}/manager`);
    revalidatePath(`/events/${eventId}`);
    revalidatePath(`/events/${eventId}/ops`);
}

export const toggleManualPositionOpen = async (eventId: string) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.findUniqueOrThrow({
        where: {id: eventId},
    });

    await prisma.event.update({
        where: {id: event.id},
        data: {
            manualPositionsOpen: !event.manualPositionsOpen,
        },
    });

    after(() => log("UPDATE", "EVENT", `Toggled manual position open for event ${event.name}`));

    revalidateEvent(event.id);
}

export const togglePositionsLocked = async (eventId: string) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.findUniqueOrThrow({
        where: {id: eventId},
    });

    await prisma.event.update({
        where: {id: event.id},
        data: {
            positionsLocked: !event.positionsLocked,
        },
    });

    after(() => log("UPDATE", "EVENT", `Toggled positions locked for event ${event.name}`));

    revalidateEvent(event.id);
}

const secondaryPositionRequest = ["Delivery", "Ground", "Tower", "Approach", "Center"];

const getEventPositionZ = (event: Event) => {
    const {minStart, maxEnd} = getPositionTimeBounds(event);
    const requestedTime = z.date().min(minStart, {
        error: 'Requested time must be within the event'
    }).max(maxEnd, {
        error: 'Requested time must be within the event'
    });

    return z.object({
        controllerId: z.string().min(1, {
            error: 'Controller is required'
        }),
        requestedPosition: z.string().min(1, {
            error: 'Requested Position is required'
        }).max(50, {
            error: 'Requested Position must be less than 50 characters'
        }),
        requestedSecondaryPosition: z.string().refine((val) => secondaryPositionRequest.includes(val), {
            error: 'Requested Secondary Position must be one of the preset positions'
        }),
        requestedStartTime: requestedTime,
        requestedEndTime: requestedTime,
        notes: z.string().optional(),
    });
}

// controllers request positions from the event page, and event staff add them from the manager page
export const saveEventPosition = async (eventId: string, formData: FormData, admin?: boolean) => {
    const session = await getSession();

    if (!session?.user) {
        return {errors: [{message: 'You must be logged in to perform this action'}]};
    }

    if (admin && !isEventStaff(session.user)) {
        return {errors: [{message: 'You do not have permission to perform this action'}]};
    }

    // same as the event page: only rostered controllers that are allowed to sign up can request a position
    if (!admin && (!isRostered(session.user) || session.user.noEventSignup)) {
        return {errors: [{message: 'You do not have permission to perform this action'}]};
    }

    const event = await prisma.event.findUnique({where: {id: eventId}});

    if (!event || (!admin && (event.hidden || event.archived))) {
        return {errors: [{message: 'Event not found'}]};
    }

    if (!admin && event.positionsLocked) {
        return {errors: [{message: 'Positions are locked for this event'}]};
    }

    const result = getEventPositionZ(event).safeParse({
        controllerId: admin ? formData.get('userId') : session.user.id,
        requestedPosition: formData.get('requestedPosition'),
        requestedSecondaryPosition: formData.get('requestedSecondaryPosition'),
        requestedStartTime: new Date(formData.get('requestedStartTime') as string),
        requestedEndTime: new Date(formData.get('requestedEndTime') as string),
        notes: formData.get('notes') || undefined,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    if ((await prisma.eventPosition.count({where: {eventId: event.id, userId: result.data.controllerId}})) > 0) {
        return {errors: [{message: admin ? 'This controller already has a position request' : 'You have already requested a position for this event'}]};
    }

    const notes = result.data.notes || '';

    // positions added by staff start with their final values filled in, unpublished
    const eventPosition = await prisma.eventPosition.create({
        data: {
            eventId: event.id,
            userId: result.data.controllerId,
            requestedPosition: result.data.requestedPosition,
            requestedSecondaryPosition: result.data.requestedSecondaryPosition,
            requestedStartTime: result.data.requestedStartTime,
            requestedEndTime: result.data.requestedEndTime,
            notes: `${notes}${admin ? `\n(MAN ASSIGN)` : ''}`,
            ...(admin && {
                finalPosition: result.data.requestedPosition,
                finalStartTime: result.data.requestedStartTime,
                finalEndTime: result.data.requestedEndTime,
                finalNotes: notes,
            }),
        },
        include: {
            user: {
                select: {
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });

    if (admin) {
        after(() => log("CREATE", "EVENT_POSITION", `Created event position for ${eventPosition.user?.firstName} ${eventPosition.user?.lastName} for ${eventPosition.requestedPosition} from ${eventPosition.requestedStartTime.toUTCString()} to ${eventPosition.requestedEndTime.toUTCString()}`));
    }

    revalidateEvent(event.id);

    return {eventPosition: {id: eventPosition.id}};
}

export const deleteEventPosition = async (eventPositionId: string, admin?: boolean) => {
    const session = await getSession();

    if (!session?.user) {
        return {errors: [{message: 'You must be logged in to perform this action'}]};
    }

    const eventPosition = await prisma.eventPosition.findUnique({
        where: {
            id: eventPositionId,
        },
        include: {
            user: true,
            event: true,
        },
    });

    if (!eventPosition) {
        return {errors: [{message: 'Event position not found'}]};
    }

    // controllers can remove their own request until positions are locked
    if (!isEventStaff(session.user) && (eventPosition.userId !== session.user.id || eventPosition.event.positionsLocked)) {
        return {errors: [{message: 'You do not have permission to perform this action'}]};
    }

    await prisma.eventPosition.delete({
        where: {
            id: eventPositionId,
        },
    });

    after(async () => {
        if (admin) {
            await log("DELETE", "EVENT_POSITION", `Deleted event position for ${eventPosition.user?.firstName} ${eventPosition.user?.lastName}`);
        }

        if (!eventPosition.user) return;

        if (eventPosition.published) {
            await sendEventPositionRemovalEmail(eventPosition.user as User, eventPosition, eventPosition.event).catch(console.error);
        } else if (admin) {
            await sendEventPositionRequestDeletedEmail(eventPosition.user as User, eventPosition.event).catch(console.error);
        }
    });

    revalidateEvent(eventPosition.eventId);
    return {};
}

const booleanFlag = z.preprocess((v) => typeof v === 'string' ? v === 'true' : v, z.boolean().optional());

const getFinalEventPositionZ = (event: Event) => {
    const {minStart, maxEnd} = getPositionTimeBounds(event);
    const finalTime = z.date().min(minStart, {
        error: 'Final time must be within the event'
    }).max(maxEnd, {
        error: 'Final time must be within the event'
    });

    return z.object({
        finalPosition: z.string().min(1, {
            error: 'Final Position is required and could not be autofilled.'
        }).max(50, {
            error: 'Final Position must be less than 50 characters'
        }),
        finalStartTime: finalTime,
        finalEndTime: finalTime,
        finalNotes: z.string().optional(),
        controllingCategory: z.enum(['ADMIN', 'ENROUTE', 'TERMINAL', 'LOCAL']).optional(),
        isInstructor: booleanFlag,
        isSolo: booleanFlag,
        isOts: booleanFlag,
        isTmu: booleanFlag,
        isCic: booleanFlag,
    });
}

// the final position falls back to the requested one when it is one of the event's presets
const getFinalPosition = (event: Event, position: EventPosition) =>
    position.finalPosition || (event.presetPositions.includes(position.requestedPosition) ? position.requestedPosition : '');

// checks the values a position would be published with
const validatePublish = (event: Event, position: EventPosition) => getFinalEventPositionZ(event).safeParse({
    finalPosition: getFinalPosition(event, position),
    finalStartTime: position.finalStartTime || position.requestedStartTime,
    finalEndTime: position.finalEndTime || position.requestedEndTime,
    finalNotes: position.finalNotes || '',
    controllingCategory: position.controllingCategory || 'LOCAL',
    isInstructor: position.isInstructor,
    isSolo: position.isSolo,
    isOts: position.isOts,
    isTmu: position.isTmu,
    isCic: position.isCic,
});

const getPositionWithEvent = (id: string) => prisma.eventPosition.findUniqueOrThrow({
    where: {id},
    include: {
        event: true,
        user: true,
    },
});

export const adminSaveEventPosition = async (eventPositionId: string, formData: FormData, publish?: boolean) => {
    await verifyPermission(isEventStaff);

    const position = await getPositionWithEvent(eventPositionId);
    const {event} = position;

    let finalPosition = formData.get('finalPosition') as string;
    if (!finalPosition && event.presetPositions.includes(position.requestedPosition)) {
        finalPosition = position.requestedPosition;
    }

    const result = getFinalEventPositionZ(event).safeParse({
        finalPosition,
        finalStartTime: new Date(formData.get('finalStartTime') as string),
        finalEndTime: new Date(formData.get('finalEndTime') as string),
        finalNotes: formData.get('finalNotes') || undefined,
        controllingCategory: formData.get('controllingCategory') || undefined,
        isInstructor: formData.get('isInstructor'),
        isSolo: formData.get('isSolo'),
        isOts: formData.get('isOts'),
        isTmu: formData.get('isTmu'),
        isCic: formData.get('isCic'),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    // saving and publishing is one update
    const eventPosition = await prisma.eventPosition.update({
        where: {id: position.id},
        data: {
            finalPosition: result.data.finalPosition,
            finalStartTime: result.data.finalStartTime,
            finalEndTime: result.data.finalEndTime,
            finalNotes: result.data.finalNotes,
            controllingCategory: result.data.controllingCategory ?? undefined,
            isInstructor: result.data.isInstructor ?? false,
            isSolo: result.data.isSolo ?? false,
            isOts: result.data.isOts ?? false,
            isTmu: result.data.isTmu ?? false,
            isCic: result.data.isCic ?? false,
            published: publish || undefined,
        },
    });

    after(async () => {
        await log("UPDATE", "EVENT_POSITION", `${publish ? 'Updated and published' : 'Updated'} event position for ${position.user?.firstName} ${position.user?.lastName} to ${eventPosition.finalPosition} from ${eventPosition.finalStartTime?.toUTCString()} to ${eventPosition.finalEndTime?.toUTCString()}`);

        if (eventPosition.published && position.user) {
            await sendEventPositionEmail(position.user as User, eventPosition, event).catch(console.error);
        }
    });

    revalidateEvent(event.id);

    return {eventPosition: {id: eventPosition.id}};
}

export const publishEventPosition = async (eventPositionId: string) => {
    await verifyPermission(isEventStaff);

    const position = await getPositionWithEvent(eventPositionId);
    const {event} = position;

    const result = validatePublish(event, position);

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const eventPosition = await prisma.eventPosition.update({
        where: {
            id: position.id,
        },
        data: {
            finalPosition: result.data.finalPosition,
            published: true,
        },
    });

    after(async () => {
        await log("UPDATE", "EVENT_POSITION", `Published event position for ${position.user?.firstName} ${position.user?.lastName} for ${eventPosition.finalPosition} from ${eventPosition.finalStartTime?.toUTCString()} to ${eventPosition.finalEndTime?.toUTCString()}`);

        if (position.user) {
            await sendEventPositionEmail(position.user as User, eventPosition, event).catch(console.error);
        }
    });

    revalidateEvent(event.id);

    return {};
}

export const unpublishEventPosition = async (eventPositionId: string) => {
    await verifyPermission(isEventStaff);

    const position = await getPositionWithEvent(eventPositionId);

    if (!position.published) {
        return {};
    }

    const eventPosition = await prisma.eventPosition.update({
        where: {
            id: position.id,
        },
        data: {
            published: false,
        },
    });

    after(async () => {
        await log("UPDATE", "EVENT_POSITION", `Unpublished event position for ${position.user?.firstName} ${position.user?.lastName} for ${eventPosition.finalPosition} from ${eventPosition.finalStartTime?.toUTCString()} to ${eventPosition.finalEndTime?.toUTCString()}`);

        if (position.user) {
            await sendEventPositionRemovalEmail(position.user as User, eventPosition, position.event).catch(console.error);
        }
    });

    revalidateEvent(position.eventId);

    return {};
}

// publishes every position of an event (none if any of them cannot be published), or unpublishes them all
export const setAllEventPositionsPublished = async (eventId: string, publish: boolean) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.findUniqueOrThrow({
        where: {id: eventId},
        include: {
            positions: {
                include: {
                    user: true,
                },
            },
        },
    });

    if (publish) {
        const problems: { name: string, errors: string[], }[] = [];

        for (const position of event.positions) {
            if (!position.user) continue;

            const errors: string[] = [];

            const duplicate = event.positions.find((p) => p !== position && p.requestedPosition === position.requestedPosition && p.finalPosition === position.finalPosition);
            if (duplicate) {
                errors.push(`Duplicate position ${position.requestedPosition}`);
            }

            const result = validatePublish(event, position);
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => issue.message));
            }

            if (errors.length > 0) {
                problems.push({name: `${position.user.firstName} ${position.user.lastName}`, errors});
            }
        }

        if (problems.length > 0) {
            return {problems};
        }
    }

    const changing = event.positions
        .filter((position) => position.published !== publish && position.user)
        .map((position) => ({...position, finalPosition: publish ? getFinalPosition(event, position) : position.finalPosition}));

    await prisma.$transaction(changing.map((position) => prisma.eventPosition.update({
        where: {
            id: position.id,
        },
        data: {
            finalPosition: position.finalPosition,
            published: publish,
        },
    })));

    after(async () => {
        await log("UPDATE", "EVENT_POSITION", `${publish ? 'Published' : 'Unpublished'} ${changing.length} event positions for ${event.name}`);

        await sendAllEmails(changing.map((position) => publish ?
            sendEventPositionEmail(position.user as User, position, event) :
            sendEventPositionRemovalEmail(position.user as User, position, event)));
    });

    revalidateEvent(event.id);

    return {};
}

export const saveOpsPlanFreeText = async (eventId: string, formData: FormData, admin?: boolean) => {
    const session = await getSession();
    if (!session?.user) {
        return { errors: [{ message: "You must be logged in to perform this action" }] };
    }

    if (!isEventStaff(session.user)) {
        return { errors: [{ message: "You do not have permission to perform this action" }] };
    }

    const event = await prisma.event.findUnique({ where: { id: eventId }, select: { name: true, positionsLocked: true } });

    if (!event) {
        return { errors: [{ message: "Event not found" }] };
    }

    if (!admin && event.positionsLocked) {
        return { errors: [{ message: "Positions are locked for this event" }] };
    }

    const opsFreeText = String(formData.get("opsFreeText") || "");

    try {
        const updated = await prisma.event.update({
            where: { id: eventId },
            data: {
                opsFreeText: opsFreeText || null,
            },
            select: { id: true, opsFreeText: true },
        });

        after(async () => {
            await log("UPDATE", "EVENT", `Updated OPS free text for event ${event.name}`);
        });

        revalidateEvent(eventId);

        return { event: updated };
    } catch (err) {
        console.error("saveOpsPlanFreeText error:", err);
        return { errors: [{ message: "Failed to save OPS free text." }] };
    }
};

export async function setOpsPlanPublished(formData: FormData) {
    const session = await getSession();
    if (!session?.user) {
        return { errors: [{ message: "You must be logged in to perform this action" }] };
    }

    if (!isEventStaff(session.user)) {
        return { errors: [{ message: "You do not have permission to perform this action" }] };
    }

    const eventId = String(formData.get('eventId'));
    const publish = String(formData.get('publish')) === 'true';

    try {
        const updated = await prisma.event.update({
            where: { id: eventId },
            data: { opsPlanPublished: publish },
            select: { id: true, opsPlanPublished: true },
        });

        after(async () => {
            await log(
                "UPDATE",
                "EVENT",
                `Set OPS plan published=${publish} for event ${eventId}`
            );
        });

        revalidateEvent(eventId);
        revalidatePath('/events/ops');

        return updated;
    } catch (err) {
        console.error("setOpsPlanPublished error:", err);
        return { errors: [{ message: "Failed to update OPS plan published status." }] };
    }
}
