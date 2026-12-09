import {getServerSession, User} from "next-auth";
import {authOptions} from "@/auth/auth";
import {notFound} from "next/navigation";
import {cache} from "react";

// these mirror the "allowed" checks used by the administration layouts
export const isStaff = (user: User) => user.roles.some((r) => ["STAFF"].includes(r));
export const isTrainingStaff = (user: User) => user.roles.some((r) => ["MENTOR", "INSTRUCTOR", "STAFF"].includes(r));
export const isEventStaff = (user: User) => user.roles.some((r) => ["EVENT_STAFF", "STAFF"].includes(r));
export const isWebSystemStaff = (user: User) => user.staffPositions.includes("WM") || user.roles.some((r) => ["WEB_TEAM"].includes(r));
export const isTaOrAtaOrWm = (user: User) => user.staffPositions.some((sp) => ["TA", "ATA", "WM"].includes(sp));
export const isTaOrAta = (user: User) => user.staffPositions.some((sp) => ["TA", "ATA"].includes(sp));
export const isTaOrWm = (user: User) => user.staffPositions.some((sp) => ["TA", "WM"].includes(sp));
export const isInstructorOrStaff = (user: User) => user.roles.some((r) => ["INSTRUCTOR", "STAFF"].includes(r));
export const isInstructorOrWm = (user: User) => user.roles.includes("INSTRUCTOR") || user.staffPositions.includes("WM");
export const isRostered = (user: User) => user.controllerStatus !== "NONE";
export const isSeniorStaff = (user: User) => user.staffPositions.some((sp) => ["ATM", "DATM", "TA", "WM"].includes(sp));

// the root layout, navbar, menus and page of one request all read the session, so it is only loaded once per request.
// use this instead of getServerSession in server components.
export const getSession = cache(() => getServerSession(authOptions));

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
