'use server';

import {LogModel, LogType, Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {GridFilterItem, GridPaginationModel, GridSortModel} from "@mui/x-data-grid";
import {isEventStaff, isStaff, isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {EVENT_ONLY_LOG_MODELS, TRAINING_ONLY_LOG_MODELS} from "@/lib/log";
import {userSearchWhere} from "@/lib/dataGrid";

export const fetchLogs = async (pagination: GridPaginationModel, sort: GridSortModel, filter?: GridFilterItem, onlyModels?: LogModel[]) => {
    const session = await verifyPermission((user) => isStaff(user) || isTrainingStaff(user) || isEventStaff(user));

    // same as the training and events logs pages: only staff can see every log
    if (!isStaff(session.user)) {
        const allowedModels = [
            ...(isTrainingStaff(session.user) ? TRAINING_ONLY_LOG_MODELS : []),
            ...(isEventStaff(session.user) ? EVENT_ONLY_LOG_MODELS : []),
        ];
        onlyModels = (onlyModels || allowedModels).filter((model) => allowedModels.includes(model));
    }

    const orderBy: Prisma.LogOrderByWithRelationInput = {};
    if (sort.length > 0) {
        orderBy.timestamp = sort[0].sort === 'asc' ? 'asc' : 'desc';
    }

    // the filter must not remove the model restriction
    const where: Prisma.LogWhereInput = {
        AND: [getWhere(filter, onlyModels), {model: {in: onlyModels || Object.values(LogModel)}}],
    };

    return prisma.$transaction([
        prisma.log.count({where}),
        prisma.log.findMany({
            orderBy,
            include: {
                user: {
                    select: {
                        cid: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            where,
            take: pagination.pageSize,
            skip: pagination.page * pagination.pageSize,
        }),
    ]);
};

const getWhere = (filter?: GridFilterItem, onlyModels?: LogModel[]): Prisma.LogWhereInput => {
    const modelWhere = {
        model: {
            in: onlyModels || Object.values(LogModel),
        },
    };

    if (!filter?.value) {
        return modelWhere;
    }

    switch (filter.field) {
        case 'model':
            return {
                model: {
                    in: [filter.value as LogModel],
                },
            };
        case 'type':
            return {
                ...modelWhere,
                type: filter.value as LogType,
            };
        case 'user':
            return {
                ...modelWhere,
                user: userSearchWhere(filter),
            };
        default:
            return modelWhere;
    }
};
