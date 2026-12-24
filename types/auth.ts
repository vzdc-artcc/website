import type {ControllerStatus, Role, StaffPosition} from "@/generated/prisma/client";

// the types of the logged-in user. they do not depend on the auth library, so import them from here and not from it.

// what VATSIM returns about an account after a login
export interface Profile {
    id: string,
    cid: string,
    personal: {
        name_first: string,
        name_last: string,
        name_full: string,
        email: string,
    },
    vatsim: {
        rating: {
            id: number,
            long: string,
            short: string,
        },
        pilotrating: {
            id: number,
            long: string,
            short: string,
        },
        division: {
            id: string,
            name: string,
        },
        region: {
            id: string,
            name: string,
        },
        subdivision: {
            id: string,
            name: string,
        },
    }
}

// the user of a session, which is the whole row of the database. this is not the User of Prisma.
export interface User {
    id: string,
    cid: string,
    operatingInitials?: string,
    firstName: string,
    lastName: string,
    fullName: string,
    email: string,
    artcc: string,
    rating: number,
    division: string,
    staffPositions: StaffPosition[],
    controllerStatus: ControllerStatus,
    roles: Role[],
    preferredName?: string,
    bio?: string,
    avatarUrl?: string,
    updatedAt: Date,
    noRequestLoas: boolean,
    noRequestTrainingAssignments: boolean,
    noRequestTrainerRelease: boolean,
    noEventSignup: boolean,
    noEditProfile: boolean,
    noForceProgressionFinish: boolean,
    excludedFromVatusaRosterUpdate: boolean,
    hiddenFromRoster: boolean,
    receiveEmail: boolean,
    newEventNotifications: boolean,
    flagAutoAssignSinglePass: boolean,

    showWelcomeMessage: boolean,

    timezone: string,
    joinDate: Date,
    discordUid?: string,

    teamspeakUid?: string,
}

export interface Session {
    user: User,
}
