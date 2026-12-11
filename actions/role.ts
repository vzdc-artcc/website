'use server';

import {Role, StaffPosition} from "@/generated/prisma/client";
import {z} from "zod";
import prisma from "@/lib/db";
import {writeDossier} from "@/actions/dossier";
import {log} from "@/actions/lib/log";
import {revalidatePath} from "next/cache";
import {isStaff, verifyPermission} from "@/lib/permissions";

const DEV_MODE = process.env.NODE_ENV === 'development';
const WEB_TEAM_MEMBERS = process.env.WEB_TEAM_MEMBERS?.split(',').map(s => s.trim()).filter(Boolean) || [];

// multi-selects arrive as one comma-joined string, which is empty when nothing is selected
const getList = (formData: FormData, name: string) => ((formData.get(name) as string) || '').split(',').filter((v) => !!v);

const staffPositionsZ = z.object({
    userId: z.string(),
    staffPositions: z.array(z.enum(StaffPosition)),
    dossier: z.string().min(1, 'Dossier entry is required'),
});

export const saveStaffPositions = async (formData: FormData) => {
    await verifyPermission(isStaff);

    const result = staffPositionsZ.safeParse({
        userId: formData.get('userId') as string,
        staffPositions: getList(formData, 'staffPositions'),
        dossier: formData.get('dossier') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    // the roles come from the database: a staff position only adds or removes the STAFF role
    const {roles} = await prisma.user.findUniqueOrThrow({
        where: {id: result.data.userId},
        select: {roles: true},
    });

    const newRoles: Role[] = roles.filter((r) => r !== "STAFF");
    if (result.data.staffPositions.length > 0) {
        newRoles.push("STAFF");
    }

    const user = await prisma.user.update({
        where: {id: result.data.userId},
        data: {
            roles: {
                set: newRoles,
            },
            staffPositions: {
                set: result.data.staffPositions,
            },
        },
    });

    await writeDossier(result.data.dossier, user.cid);
    await log("UPDATE", "STAFF_POSITION", `Staff positions updated for ${user.firstName} ${user.lastName} (${user.cid})`);
    revalidatePath(`/admin/staff/${user.cid}`);
    revalidatePath(`/controllers/roster`, 'layout');
    return {user: {id: user.id}};
}

const rolesZ = z.object({
    userId: z.string(),
    roles: z.array(z.enum(Role)),
    dossier: z.string().min(1, 'Dossier entry is required'),
});

export const saveRoles = async (formData: FormData) => {
    const session = await verifyPermission(isStaff);

    const result = rolesZ.safeParse({
        userId: formData.get('userId') as string,
        roles: getList(formData, 'roles'),
        dossier: formData.get('dossier') as string,
    });

    if (!result.success) {
        return {errors: result.error.issues};
    }

    if (!DEV_MODE && session.user.id === result.data.userId) {
        return {errors: [{message: "You cannot change your own roles."}]};
    }

    if (result.data.roles.includes("MENTOR") && result.data.roles.includes("INSTRUCTOR")) {
        return {errors: [{message: "You must pick either MENTOR or INSTRUCTOR, not both."}]};
    }

    // only the controllers listed in WEB_TEAM_MEMBERS can have the WEB_TEAM role
    if (result.data.roles.includes("WEB_TEAM")) {
        const {cid} = await prisma.user.findUniqueOrThrow({
            where: {id: result.data.userId},
            select: {cid: true},
        });
        if (!WEB_TEAM_MEMBERS.includes(cid)) {
            return {errors: [{message: "This controller cannot be on the web team."}]};
        }
    }

    const user = await prisma.user.update({
        where: {id: result.data.userId},
        data: {
            roles: {
                set: result.data.roles,
            },
        },
    });

    await writeDossier(result.data.dossier, user.cid);
    await log("UPDATE", "ROLE", `Roles updated for ${user.firstName} ${user.lastName} (${user.cid})`);
    revalidatePath(`/admin/staff/${user.cid}`);
    revalidatePath(`/controllers/roster`, 'layout');
    return {user: {id: user.id}};
}
