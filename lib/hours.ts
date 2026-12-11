import 'server-only';

import prisma from "@/lib/db";
import {Prisma} from "@/generated/prisma/client";
import {getMonth} from "@/lib/date";

export type FacilityHours = {
    deliveryHours: number,
    groundHours: number,
    towerHours: number,
    approachHours: number,
    centerHours: number,
};

const sumFacilityHours = {
    deliveryHours: true,
    groundHours: true,
    towerHours: true,
    approachHours: true,
    centerHours: true,
} as const;

// a _sum result, with 0 for facilities that have no rows
const toFacilityHours = (sum: { [K in keyof FacilityHours]: number | null }): FacilityHours => ({
    deliveryHours: sum.deliveryHours || 0,
    groundHours: sum.groundHours || 0,
    towerHours: sum.towerHours || 0,
    approachHours: sum.approachHours || 0,
    centerHours: sum.centerHours || 0,
});

export const getTotal = (hours: FacilityHours) => hours.deliveryHours + hours.groundHours + hours.towerHours + hours.approachHours + hours.centerHours;

// the hours of every facility added up by the database
export const getFacilityHours = async (where: Prisma.ControllerLogMonthWhereInput) => {
    const {_sum} = await prisma.controllerLogMonth.aggregate({
        where,
        _sum: sumFacilityHours,
    });

    return toFacilityHours(_sum);
}

export async function getMonthHours(month: number, year: number) {
    return getTotal(await getFacilityHours({month, year})).toFixed(3);
}

export async function getAllTimeHours() {
    return getTotal(await getFacilityHours({}));
}

// the hours of each month (0-11) that has rows, in month order
export const getMonthLogs = async (where: Prisma.ControllerLogMonthWhereInput) => {
    const months = await prisma.controllerLogMonth.groupBy({
        by: ['month'],
        where,
        _sum: sumFacilityHours,
        orderBy: {
            month: 'asc',
        },
    });

    return months.map((month) => ({
        title: getMonth(month.month),
        ...toFacilityHours(month._sum),
    }));
}

// each controller's hours with the fields the statistics pages show, most hours first.
// take limits the users loaded to the top controllers.
export const getControllerHours = async (where: Prisma.ControllerLogMonthWhereInput, take?: number) => {
    const totals = (await prisma.controllerLogMonth.groupBy({
        by: ['logId'],
        where,
        _sum: sumFacilityHours,
    }))
        .map((log) => ({logId: log.logId, hours: toFacilityHours(log._sum)}))
        .sort((a, b) => getTotal(b.hours) - getTotal(a.hours))
        .slice(0, take);

    const logs = await prisma.controllerLog.findMany({
        where: {
            id: {
                in: totals.map((total) => total.logId),
            },
        },
        select: {
            id: true,
            user: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                    preferredName: true,
                    rating: true,
                },
            },
        },
    });

    const users = new Map(logs.map((log) => [log.id, log.user]));

    return totals
        .filter((total) => users.has(total.logId))
        .map((total) => ({
            user: users.get(total.logId)!,
            hours: total.hours,
            total: getTotal(total.hours),
        }));
}

export type ControllerHours = Awaited<ReturnType<typeof getControllerHours>>[number];

// the rows of the controller totals table
export const toControllerLog = (controllers: ControllerHours[]) => controllers.map((controller) => ({
    title: `${controller.user.firstName} ${controller.user.lastName} (${controller.user.cid})`,
    ...controller.hours,
}));
