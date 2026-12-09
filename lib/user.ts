import 'server-only';

import {User} from "next-auth";
import prisma from "@/lib/db";
import {revalidatePath} from "next/cache";
import {getController} from "@/actions/vatusa/controller";

// this is also used by the roster updater (no session), so it cannot be a server action.

export const refreshAccountData = async (user: User, silent?: boolean,) => {

    if (user.updatedAt && new Date().getTime() - new Date(user.updatedAt).getTime() < 300000) {
        if (silent) return;
        return 'Please wait at least 5 minutes before refreshing your account information.';
    }

    const controller = await getController(user.cid);
    if (!controller) return;
    await prisma.user.update({
        data: {
            rating: controller.rating,
            email: controller.email,
            firstName: controller.fname,
            lastName: controller.lname,
            fullName: `${controller.fname} ${controller.lname}`,
            updatedAt: new Date(),
        },
        where: {
            id: user.id,
        }
    });

    revalidatePath('/', "layout");
}