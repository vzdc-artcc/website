import {Profile, User} from "@/types/auth";
import {ControllerStatus, Role, StaffPosition} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {getOperatingInitials} from "@/actions/lib/oi";
import {OAuthConfig} from "next-auth/providers/oauth";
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
export default function VatsimProvider(clientId?: string, clientSecret?: string) {
    return {
        id: 'vatsim',
        name: 'VATSIM',
        type: 'oauth',
        // when a user attempts to sign in, a link is generated with the following scopes.
        // the url property is just the base url for all the other parameters to attach to
        authorization: {
            url: `${VATSIM_URL}/oauth/authorize`,
            params: {scope: "email vatsim_details full_name"},
        },
        // after a user has logged in, a code is passed back to this app from VATSIM.
        // using this code, an access token is fetched using the following url
        // again, parameters are automatically added thanks to next-auth
        token: {
            url: `${VATSIM_URL}/oauth/token`,
        },
        // once the access token is obtained, it is used to fetched data about the user, such as cid, rating, name, etc..
        userinfo: {
            url: `${VATSIM_URL}/api/user`,
        },

        // user is transformed into a different format than what VATSIM provides before being saved in the database and logged in
        profile: async ({data}: { data: Profile }) => {
            return {
                id: data.cid,
                cid: data.cid,
                firstName: data.personal.name_first,
                lastName: data.personal.name_last,
                fullName: data.personal.name_full,
                email: data.personal.email,
                artcc: data.vatsim.subdivision.id || '',
                division: data.vatsim.division.id || '',
                rating: data.vatsim.rating.id,
                updatedAt: new Date(),
                ...(await getVatusaData(data)),
            } as User;
        },
        clientId,
        clientSecret,
    } satisfies OAuthConfig<any>;
}

export const getVatusaData = async (data: Profile | User): Promise<{
    controllerStatus: ControllerStatus,
    roles: Role[],
    staffPositions: StaffPosition[],
    joinDate: Date,
    operatingInitials?: string,
}> => {

    let operatingInitials;
    if ('personal' in data && 'name_first' in data.personal && 'name_last' in data.personal) {
        const otherInitials = (await prisma.user.findMany({
            where: {
                cid: {
                    not: data.cid,
                },
                operatingInitials: {
                    not: null,
                },
            },
            select: {
                operatingInitials: true,
            },
        })).map((user) => user.operatingInitials as string);
        operatingInitials = await getOperatingInitials(data.personal.name_first, data.personal.name_last, otherInitials);
    }

    const {status} = await getVatusaAccount(data.cid);

    return {
        ...status,
        operatingInitials: status.controllerStatus === "NONE" ? undefined : operatingInitials,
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
