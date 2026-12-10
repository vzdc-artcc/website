'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {sendMissionCreatedEmail} from "@/actions/mail/sua";
import {verifyPermission} from "@/lib/permissions";
import {after} from "next/server";

export const createSuaRequest = async (formData: FormData) => {
    const session = await verifyPermission();

    const existingMissions = await prisma.suaBlock.count({
        where: {
            userId: session.user.id,
            start: {
                gte: new Date(),
            },
        },
    });

    if (existingMissions >= 2) {
        return {errors: [{message: "You can only have 2 active SUA requests at a time."}]};
    }

    const suaRequestZ = z.object({
        afiliation: z.string().min(1, 'Name must be at least 1 character long'),
        start: z.date({
            error: (issue) => issue.input === undefined ? "You must select a start date." : undefined
        }),
        end: z.date({
            error: (issue) => issue.input === undefined ? "You must select an end date." : undefined
        }),
        details: z.string().min(1, 'Description must be at least 1 character long'),
    });

    const result = suaRequestZ.safeParse({
        afiliation: formData.get('afiliation') as string,
        start: formData.get('start') ? new Date(formData.get('start') as string) : undefined,
        end: formData.get('end') ? new Date(formData.get('end') as string) : undefined,
        details: formData.get('details') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    if (result.data.start.getTime() >= result.data.end.getTime()) {
        return {errors: [{message: "Start date must be before end date."}]};
    }

    if (result.data.start.getTime() < Date.now()) {
        return {errors: [{message: "Start date must be in the future."}]};
    }

    if (result.data.end.getTime() - result.data.start.getTime() < 30 * 60 * 1000) {
        return {errors: [{message: "Duration of the SUA request must be greater than 30 minutes."}]};
    }

    if (result.data.end.getTime() - result.data.start.getTime() > 12 * 60 * 60 * 1000) {
        return {errors: [{message: "Duration of the SUA request must not exceed 12 hours."}]};
    }

    let requestedAirspace: {
        [key: string]: {
            top?: string;
            bottom?: string;
        }
    } = {};

    for (const [key, value] of formData.entries()) {
        if (key.startsWith('airspace.')) {
            const airspaceDetails = key.replace('airspace.', '').split('.');
            const existing = requestedAirspace[airspaceDetails[0]] || {};
            if (!Number.isInteger(Number(value))) {
                return {errors: [{message: `Invalid value for airspace ${airspaceDetails[0]}`}]};
            } else if (value && `${value}`.length != 3) {
                return {errors: [{message: `Airspace ${airspaceDetails[0]} must be a 3-digit altitude in FL.`}]};
            }

            if (airspaceDetails[1] === 'top') {
                existing.top = value as string;
            } else if (airspaceDetails[1] === 'bottom') {
                existing.bottom = value as string;
            }
            requestedAirspace[airspaceDetails[0]] = existing;
        }
    }

    requestedAirspace = Object.fromEntries(
        Object.entries(requestedAirspace).filter(([_, value]) => value.top && value.bottom)
    );

    const isStartWithin24Hours = (result.data.start.getTime() - Date.now()) <= 24 * 60 * 60 * 1000;

    const missionNumber = isStartWithin24Hours
        ? `${Math.floor(Math.random() * 900) + 100}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`
        : `${Math.floor(Math.random() * 9000) + 1000}`;

    const mission = await prisma.suaBlock.create({
        data: {
            user: {
                connect: {
                    id: session.user.id,
                }
            },
            afiliation: result.data.afiliation,
            start: result.data.start,
            end: result.data.end,
            details: result.data.details,
            missionNumber,
            airspace: {
                createMany: {
                    data: Object.entries(requestedAirspace).map(([key, value]) => ({
                        identifier: key,
                        bottomAltitude: value.bottom as string,
                        topAltitude: value.top as string,
                    })),
                },
            },
        },
        include: {
            airspace: true,
        }
    });

    after(() => sendMissionCreatedEmail(session.user, mission).catch(console.error));

    return {mission: {id: mission.id}};
}

export const deleteSuaRequest = async (missionId: string) => {
    const session = await verifyPermission();

    const mission = await prisma.suaBlock.findUnique({
        where: {
            id: missionId,
        },
        select: {
            userId: true,
        },
    });

    if (!mission || mission.userId !== session.user.id) {
        return {errors: [{message: "Mission not found or you do not have permission to delete it."}]};
    }

    await prisma.suaBlock.delete({
        where: {
            id: missionId,
        }
    });

    return {};
}
