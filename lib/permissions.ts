import {getServerSession} from "next-auth";
import {Session, User} from "@/types/auth";
import {authOptions} from "@/auth/auth";
import {notFound} from "next/navigation";
import {cache} from "react";

export * from "@/lib/roles";

// the root layout, navbar, menus and page of one request all read the session, so it is only loaded once per request.
// use this instead of getServerSession everywhere, so only this file has to know the auth library.
export const getSession = cache((): Promise<Session | null> => getServerSession(authOptions));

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
