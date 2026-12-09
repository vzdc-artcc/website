import {getServerSession, User} from "next-auth";
import {authOptions} from "@/auth/auth";

// these mirror the "allowed" checks used by the administration layouts
export const isStaff = (user: User) => user.roles.some((r) => ["STAFF"].includes(r));
export const isTrainingStaff = (user: User) => user.roles.some((r) => ["MENTOR", "INSTRUCTOR", "STAFF"].includes(r));
export const isEventStaff = (user: User) => user.roles.some((r) => ["EVENT_STAFF", "STAFF"].includes(r));
export const isWebSystemStaff = (user: User) => user.staffPositions.includes("WM") || user.roles.some((r) => ["WEB_TEAM"].includes(r));
export const isTaOrAtaOrWm = (user: User) => user.staffPositions.some((sp) => ["TA", "ATA", "WM"].includes(sp));
export const isRostered = (user: User) => user.controllerStatus !== "NONE";

// server actions are public endpoints, so every action must check the session itself instead of relying on the page layout.
// returns the session when the user is logged in and (if provided) passes the allowed check.
export const verifyPermission = async (allowed?: (user: User) => boolean) => {
    const session = await getServerSession(authOptions);

    if (!session || (allowed && !allowed(session.user))) {
        throw new Error('You do not have permission to perform this action.');
    }

    return session;
}
