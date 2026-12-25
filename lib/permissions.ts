import {Session, User} from "@/types/auth";
import {getAuth} from "@/auth/auth";
import prisma from "@/lib/db";
import {headers} from "next/headers";
import {notFound} from "next/navigation";
import {cache} from "react";

export * from "@/lib/roles";

// the root layout, navbar, menus and page of one request all read the session, so it is only loaded once per request.
// better-auth only says whose session it is. the user comes from prisma, so it always has every column: a restriction
// like noEventSignup that is missing would count as allowed.
export const getSession = cache(async (): Promise<Session | null> => {
    const requestHeaders = await headers();

    try {
        const session = await getAuth().api.getSession({headers: requestHeaders});
        if (!session) return null;

        const user = await prisma.user.findUnique({where: {id: session.user.id}});
        return user && {user: user as User};
    } catch (e) {
        // the public pages still work without a session
        console.error('Failed to load the session', e);
        return null;
    }
});

// server actions are public endpoints, so every action must check the session itself instead of relying on the page layout.
// returns the session when the user is logged in and (if provided) passes the allowed check.
export const verifyPermission = async (allowed?: (user: User) => boolean) => {
    const session = await getSession();

    if (!session || (allowed && !allowed(session.user))) {
        throw new Error('You do not have permission to perform this action.');
    }

    return session;
}

// layouts do not stop the pages inside them from rendering (and sending their data to the browser), so every page
// in an administration section has to check the permission itself. the layout still shows the "no access" message.
export const verifyPagePermission = async (allowed?: (user: User) => boolean) => {
    const session = await getSession();

    if (!session || (allowed && !allowed(session.user))) {
        notFound();
    }

    return session;
}
