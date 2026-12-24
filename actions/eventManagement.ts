'use server';

import prisma from "@/lib/db";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {User} from "@/types/auth";
import {revalidatePath} from "next/cache";
import {sendEventPositionEmail, sendEventPositionRemovalEmail, sendEventPostedEmail} from "./mail/event";
import {UTApi} from "uploadthing/server";
import {isEventStaff, verifyPermission} from "@/lib/permissions";
import {sendAllEmails} from "@/lib/email";

const ut = new UTApi();

export const toggleEventHidden = async (eventId: string) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.findUniqueOrThrow({
        where: {id: eventId},
    });

    if (event.archived) {
        return {errors: [{message: 'Archived events cannot be shown.'}]};
    }

    await prisma.event.update({
        where: {
            id: event.id,
        },
        data: {
            hidden: !event.hidden,
            positionsLocked: true,
            manualPositionsOpen: false,
        }
    });

    revalidatePath('/events', 'layout');

    after(async () => {
        await log("UPDATE", "EVENT", `${event.hidden ? 'Showed' : 'Hidden'} event ${event.name}.`);

        if (event.hidden) {
            const users = await prisma.user.findMany({
                where: {
                    newEventNotifications: true,
                    controllerStatus: {
                        not: 'NONE',
                    },
                },
            });

            await sendAllEmails(users.map((user) => sendEventPostedEmail(user as User, event)));
        }
    });

    return {};
}

export const toggleEventArchived = async (eventId: string) => {
    await verifyPermission(isEventStaff);

    const event = await prisma.event.findUniqueOrThrow({
        where: {id: eventId},
    });

    if (event.archived && event.end < new Date()) {
        return {errors: [{message: 'Cannot unarchive an event that has ended. If you really want to unarchive this event, please change the start and end times.'}]};
    }

    // archiving removes the banner
    const updatedEvent = await prisma.event.update({
        where: {
            id: event.id,
        },
        data: {
            archived: event.archived ? null : new Date(),
            hidden: true,
            positionsLocked: true,
            manualPositionsOpen: false,
            bannerKey: event.archived ? event.bannerKey : null,
        },
        include: {
            positions: {
                where: {
                    published: true,
                },
                include: {
                    user: true,
                },
            },
        },
    });

    revalidatePath('/events', 'layout');

    after(async () => {
        await log("UPDATE", "EVENT", `${event.archived ? 'Unarchived' : 'Archived'} event ${event.name}.`);

        if (updatedEvent.archived && event.bannerKey) {
            await ut.deleteFiles(event.bannerKey).catch(console.error);
        }

        // the assigned controllers are only told about events that have not started
        if (updatedEvent.start > new Date()) {
            await sendAllEmails(updatedEvent.positions.map((position) => updatedEvent.archived ?
                sendEventPositionRemovalEmail(position.user as User, position, updatedEvent) :
                sendEventPositionEmail(position.user as User, position, updatedEvent)));
        }
    });

    return {};
}
