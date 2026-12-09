import {GridFilterItem} from "@mui/x-data-grid";

// the filter comes from the client, so only the string operators prisma and the data tables share are passed through.
const STRING_OPERATORS = ['contains', 'equals', 'startsWith', 'endsWith'];

export const stringFilter = (filter: GridFilterItem) => {
    const operator = STRING_OPERATORS.includes(filter.operator) ? filter.operator : 'contains';
    return {
        [operator]: filter.value as string,
        mode: 'insensitive' as const,
    };
}

export const userSearchWhere = (filter: GridFilterItem) => ({
    OR: [
        {cid: stringFilter(filter)},
        {fullName: stringFilter(filter)},
    ],
});
