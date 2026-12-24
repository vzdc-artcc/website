import {User} from "@/types/auth";

// the role and staff position checks. they do not use the session, so client components can use them too.
type RoleUser = Pick<User, 'roles' | 'staffPositions' | 'controllerStatus'>;

// these mirror the "allowed" checks used by the administration layouts
export const isStaff = (user: RoleUser) => user.roles.some((r) => ["STAFF"].includes(r));
export const isTrainingStaff = (user: RoleUser) => user.roles.some((r) => ["MENTOR", "INSTRUCTOR", "STAFF"].includes(r));
export const isEventStaff = (user: RoleUser) => user.roles.some((r) => ["EVENT_STAFF", "STAFF"].includes(r));
export const isWebSystemStaff = (user: RoleUser) => user.staffPositions.includes("WM") || user.roles.some((r) => ["WEB_TEAM"].includes(r));
export const isTaOrAtaOrWm = (user: RoleUser) => user.staffPositions.some((sp) => ["TA", "ATA", "WM"].includes(sp));
export const isTaOrAta = (user: RoleUser) => user.staffPositions.some((sp) => ["TA", "ATA"].includes(sp));
export const isTaOrWm = (user: RoleUser) => user.staffPositions.some((sp) => ["TA", "WM"].includes(sp));
export const isInstructorOrStaff = (user: RoleUser) => user.roles.some((r) => ["INSTRUCTOR", "STAFF"].includes(r));
export const isInstructorOrWm = (user: RoleUser) => user.roles.includes("INSTRUCTOR") || user.staffPositions.includes("WM");
export const isRostered = (user: RoleUser) => user.controllerStatus !== "NONE";
export const isSeniorStaff = (user: RoleUser) => user.staffPositions.some((sp) => ["ATM", "DATM", "TA", "WM"].includes(sp));
