'use server';

import {z} from "zod";
import prisma from "@/lib/db";
import {after} from "next/server";
import {log} from "@/actions/lib/log";
import {isStaff, verifyPermission} from "@/lib/permissions";

const prefixesZ = z.object({
    prefixes: z.array(z.string().trim().toUpperCase().min(1)),
});

// there is only one row of prefixes, so it is replaced
export const updatePrefixes = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = prefixesZ.safeParse({
        prefixes: ((formData.get('prefixes') as string) || '').split(',').filter((prefix) => !!prefix.trim()),
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    const [, prefixes] = await prisma.$transaction([
        prisma.statisticsPrefixes.deleteMany(),
        prisma.statisticsPrefixes.create({
            data: {
                prefixes: result.data.prefixes,
            },
        }),
    ]);

    after(() => log('UPDATE', "STATISTICS_PREFIXES", `Updated statistics prefixes to ${prefixes.prefixes.join(',')}`));

    return {prefixes};
}
