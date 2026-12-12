import 'server-only';

import prisma from "@/lib/db";
import {Prisma} from "@/generated/prisma/client";

// the fields of an event position's controller that the manager page shows
export const eventPositionUserSelect = {
    id: true,
    cid: true,
    firstName: true,
    lastName: true,
    rating: true,
    controllerStatus: true,
    avatarUrl: true,
} satisfies Prisma.UserSelect;

export type EventPositionUser = Prisma.UserGetPayload<{ select: typeof eventPositionUserSelect, }>;

// the positions of an event, each with its controller's active solo endorsement
export const getManagerEventPositions = async (eventId: string) => {
    const positions = await prisma.eventPosition.findMany({
        where: {
            eventId,
        },
        include: {
            user: {
                select: eventPositionUserSelect,
            },
        },
    });

    const userIds = positions.map((position) => position.userId).filter((id): id is string => !!id);

    const solos = await prisma.soloCertification.findMany({
        where: {
            userId: {
                in: userIds,
            },
            expires: {
                gt: new Date(),
            },
        },
        select: {
            userId: true,
            position: true,
            expires: true,
        },
    });

    return positions
        .map((position) => ({
            ...position,
            soloCert: solos.find((solo) => solo.userId === position.userId) || null,
        }))
        .sort((a, b) => (a.user?.lastName || '').localeCompare(b.user?.lastName || ''));
}

export type ManagerEventPosition = Awaited<ReturnType<typeof getManagerEventPositions>>[number];

// the certifications and the last archived event each controller was published for
export const getEventControllerInfo = async (userIds: string[]) => {
    if (userIds.length === 0) {
        return {certifications: {}, lastControlled: {}};
    }

    const lastPositionWhere = {
        userId: {in: userIds},
        published: true,
        event: {archived: {not: null}},
    };

    // prisma applies distinct after loading every row, so the database finds each controller's latest position instead
    // (by its requested start, which falls inside its event) and only those rows are loaded
    const [certifications, latest] = await Promise.all([
        prisma.certification.findMany({
            where: {
                userId: {in: userIds},
            },
            select: {
                id: true,
                userId: true,
                certificationOption: true,
                certificationTypeId: true,
                certificationType: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: {certificationTypeId: 'asc'},
        }),
        prisma.eventPosition.groupBy({
            by: ['userId'],
            where: lastPositionWhere,
            _max: {
                requestedStartTime: true,
            },
        }),
    ]);

    const latestPositions = latest.length === 0 ? [] : await prisma.eventPosition.findMany({
        where: {
            ...lastPositionWhere,
            OR: latest.map((position) => ({
                userId: position.userId,
                requestedStartTime: position._max.requestedStartTime!,
            })),
        },
        select: {
            id: true,
            userId: true,
            finalPosition: true,
            requestedPosition: true,
            event: {
                select: {
                    id: true,
                    name: true,
                    start: true,
                },
            },
        },
    });

    // two positions with the same start count once
    const lastPositions = [...new Map(latestPositions.map((position) => [position.userId, position])).values()];

    return {
        certifications: Object.groupBy(certifications, (certification) => certification.userId),
        lastControlled: Object.fromEntries(lastPositions.map((position) => [position.userId, {
            id: position.event.id,
            name: position.event.name,
            date: position.event.start,
            assignedPosition: position.finalPosition ?? position.requestedPosition,
            eventPositionId: position.id,
        }])),
    };
}
