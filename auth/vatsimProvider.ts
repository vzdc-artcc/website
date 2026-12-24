import {Profile} from "@/types/auth";
import {ControllerStatus, Role, StaffPosition} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {getOperatingInitials} from "@/actions/lib/oi";
import {GenericOAuthConfig} from "better-auth/plugins";
import {requestTimeout} from "@/lib/timeout";

// vatusa facility id from environment variables
const VATUSA_FACILITY = process.env['VATUSA_FACILITY'];
const VATUSA_API_KEY = process.env['VATUSA_API_KEY'] || '';
// detect if the app is in development mode
const DEV_MODE = process.env.NODE_ENV === "development";
// vatsim oauth endpoint base url from environment variables
const VATSIM_URL = process.env.DEV_MODE === "true" ? 'https://auth-dev.vatsim.net' : 'https://auth.vatsim.net';

// enables authentication with vatsim
// needs a client and secret key to work correctly
// https://www.vatsim.dev
export const vatsimProvider = () => ({
    // VATSIM sends the user back to /api/auth/callback/<this id>, and it is stored with every account
    providerId: 'vatsim',
    clientId: process.env['VATSIM_CLIENT_ID'] || '',
    clientSecret: process.env['VATSIM_CLIENT_SECRET'],
    // when a user attempts to sign in, a link is generated with the following scopes.
    authorizationUrl: `${VATSIM_URL}/oauth/authorize`,
    scopes: ['email', 'vatsim_details', 'full_name'],
    // after a user has logged in, a code is passed back to this app from VATSIM.
    // using this code, an access token is fetched using the following url
    tokenUrl: `${VATSIM_URL}/oauth/token`,
    authentication: 'basic',
    pkce: false,
    // once the access token is obtained, it is used to fetch data about the user, such as cid, rating, name, etc..
    getUserInfo: async ({accessToken}) => {
        const res = await fetch(`${VATSIM_URL}/api/user`, {
            headers: {Authorization: `Bearer ${accessToken}`, Accept: 'application/json'},
            signal: requestTimeout(),
            cache: 'no-store',
        });

        if (!res.ok) {
            console.error(`Failed to fetch VATSIM user: ${res.status}`);
            return null;
        }

        const data = (await res.json()).data as Profile;

        // the id is what finds the account of the user, so it always has to be the CID
        return {...data, id: data.cid, emailVerified: false};
    },
    // user is transformed into a different format than what VATSIM provides. this is only saved when the user is new,
    // the roster updater keeps it up to date after that.
    mapProfileToUser: (profile) => {
        const data = profile as unknown as Profile;

        return {
            name: data.personal.name_full,
            email: data.personal.email,
            cid: String(data.cid),
            firstName: data.personal.name_first,
            lastName: data.personal.name_last,
            artcc: data.vatsim.subdivision.id || '',
            division: data.vatsim.division.id || '',
            rating: data.vatsim.rating.id,
        };
    },
} satisfies GenericOAuthConfig);

// the roster status, roles and operating initials of a user who logs in for the first time
export const getNewUserVatusaData = async (cid: string, firstName: string, lastName: string) => {
    const {status} = await getVatusaAccount(cid);

    if (status.controllerStatus === "NONE") return status;

    const otherInitials = (await prisma.user.findMany({
        where: {
            operatingInitials: {
                not: null,
            },
        },
        select: {
            operatingInitials: true,
        },
    })).map((user) => user.operatingInitials as string);

    return {
        ...status,
        operatingInitials: await getOperatingInitials(firstName, lastName, otherInitials),
    };
}

type VatusaUser = {
    cid: number,
    fname: string,
    lname: string,
    email: string,
    rating: number,
    facility: string,
    facility_join: Date,
    roles: {
        facility: string,
        role: string,
    }[],
    visiting_facilities: {
        facility: string,
        created_at: Date,
    }[],
};

// one VATUSA request gives a controller's roster status and their account details (none in development)
export const getVatusaAccount = async (cid: string): Promise<{
    status: {
        controllerStatus: ControllerStatus,
        roles: Role[],
        staffPositions: StaffPosition[],
        joinDate: Date,
    },
    account?: Pick<VatusaUser, 'fname' | 'lname' | 'email' | 'rating'>,
}> => {
    if (DEV_MODE) {
        return {
            status: {
                controllerStatus: "HOME",
                roles: [
                    "CONTROLLER", "EVENT_STAFF", "MENTOR", "INSTRUCTOR", "STAFF",
                ],
                staffPositions: [
                    "ATM"
                ],
                joinDate: new Date(),
            },
        };
    }

    const res = await fetch(`https://api.vatusa.net/v2/user/${cid}?apikey=${VATUSA_API_KEY}`, {
        signal: requestTimeout(),
        cache: 'no-store',
    });

    if (!res.ok) {
        throw new Error('Failed to fetch VATUSA data');
    }

    const controller = (await res.json()).data as VatusaUser;

    const controllerRoles = controller.roles.filter(r => r.facility === VATUSA_FACILITY).map(r => r.role);

    const visitingFacilityEntry = controller.visiting_facilities.find(vf => vf.facility === VATUSA_FACILITY);

    const controllerStatus: ControllerStatus = controller.facility === VATUSA_FACILITY ? "HOME" : visitingFacilityEntry ? "VISITOR" : "NONE";

    return {
        status: {
            controllerStatus,
            joinDate: controllerStatus === "HOME" ? controller.facility_join : visitingFacilityEntry ? visitingFacilityEntry?.created_at : new Date(),
            ...getRolesAndStaffPositions(controllerRoles),
        },
        account: {
            fname: controller.fname,
            lname: controller.lname,
            email: controller.email,
            rating: controller.rating,
        },
    };
}

export const getRolesAndStaffPositions = (controllerRoles: string[]) => {
    const roles: Role[] = [];
    const staffPositions: StaffPosition[] = [];
    roles.push("CONTROLLER");
    if (controllerRoles.includes("MTR")) {
        staffPositions.push("MTR");
        roles.push("MENTOR");
    }
    if (controllerRoles.includes("INS")) {
        staffPositions.push("INS");
        roles.push("INSTRUCTOR");
    }
    if (controllerRoles.includes("ATM")) {
        staffPositions.push("ATM");
        roles.push("STAFF");
    }
    if (controllerRoles.includes("DATM")) {
        staffPositions.push("DATM");
        roles.push("STAFF");
    }
    if (controllerRoles.includes("TA")) {
        staffPositions.push("TA");
        roles.push("STAFF");
    }
    if (controllerRoles.includes("EC")) {
        staffPositions.push("EC");
        roles.push("STAFF");
    }
    if (controllerRoles.includes("FE")) {
        staffPositions.push("FE");
        roles.push("STAFF");
    }
    if (controllerRoles.includes("WM")) {
        staffPositions.push("WM");
        roles.push("STAFF");
    }
    return {roles, staffPositions};
}
