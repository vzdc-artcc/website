import 'server-only';

import prisma from "@/lib/db";
import {cache} from "react";

// the ops plan of an event, with only the fields OpsPlanView shows. the public page only gets the published positions.
// cached so the public ops page and OpsPlanView share one query
export const getOpsPlanEvent = cache(async (eventId: string, publishedOnly?: boolean) => {
    return prisma.event.findUnique({
        where: {id: eventId},
        select: {
            id: true,
            name: true,
            start: true,
            end: true,
            hidden: true,
            archived: true,
            featuredFields: true,
            featuredFieldConfigs: true,
            presetPositions: true,
            tmis: true,
            opsFreeText: true,
            opsPlanPublished: true,
            opsPlanner: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                    fullName: true,
                    rating: true,
                },
            },
            positions: {
                where: publishedOnly ? {published: true} : undefined,
                orderBy: {requestedStartTime: 'asc'},
                select: {
                    id: true,
                    requestedPosition: true,
                    requestedStartTime: true,
                    requestedEndTime: true,
                    finalPosition: true,
                    finalStartTime: true,
                    finalEndTime: true,
                    finalNotes: true,
                    published: true,
                    controllingCategory: true,
                    isInstructor: true,
                    isSolo: true,
                    isOts: true,
                    isTmu: true,
                    isCic: true,
                    user: {
                        select: {
                            id: true,
                            cid: true,
                            firstName: true,
                            lastName: true,
                            rating: true,
                        },
                    },
                },
            },
            eventTmis: {
                orderBy: {createdAt: 'asc'},
                select: {
                    id: true,
                    category: true,
                    text: true,
                    createdAt: true,
                },
            },
        },
    });
});
