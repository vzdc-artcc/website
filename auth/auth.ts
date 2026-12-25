import 'server-only';

import {betterAuth} from "better-auth";
import {prismaAdapter} from "better-auth/adapters/prisma";
import {APIError} from "better-auth/api";
import {genericOAuth} from "better-auth/plugins";
import {getNewUserVatusaData, vatsimProvider} from "@/auth/vatsimProvider";
import prisma from "@/lib/db";

const DAY = 60 * 60 * 24;

// the columns of a user that better-auth has to know to create one. they are not part of the session it returns,
// getSession in lib/permissions.ts loads the whole user instead.
const fromVatsim = {required: false, returned: false} as const;
const fromVatusa = {required: false, returned: false, input: false} as const;

const createAuth = () => {
    const baseURL = new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000').origin;

    return betterAuth({
        baseURL,
        secret: process.env.NEXTAUTH_SECRET,
        // not a transaction, because the VATUSA request of a new user would keep a connection of the small pool busy
        database: prismaAdapter(prisma, {provider: 'postgresql'}),
        // VATSIM is the only way to log in
        emailAndPassword: {enabled: false},
        plugins: [
            genericOAuth({config: [vatsimProvider()]}),
        ],
        // the tables were made for next-auth, so some columns have other names
        user: {
            fields: {
                name: 'fullName',
                image: 'avatarUrl',
                emailVerified: 'emailIsVerified',
            },
            additionalFields: {
                cid: {type: 'string', ...fromVatsim},
                firstName: {type: 'string', ...fromVatsim},
                lastName: {type: 'string', ...fromVatsim},
                artcc: {type: 'string', ...fromVatsim},
                division: {type: 'string', ...fromVatsim},
                rating: {type: 'number', ...fromVatsim},
                controllerStatus: {type: 'string', ...fromVatusa},
                roles: {type: 'string[]', ...fromVatusa},
                staffPositions: {type: 'string[]', ...fromVatusa},
                operatingInitials: {type: 'string', ...fromVatusa},
                joinDate: {type: 'date', ...fromVatusa},
            },
        },
        session: {
            expiresIn: 30 * DAY,
            updateAge: DAY,
            fields: {
                token: 'sessionToken',
                expiresAt: 'expires',
            },
        },
        account: {
            fields: {
                providerId: 'provider',
                accountId: 'providerAccountId',
                accessToken: 'access_token',
                refreshToken: 'refresh_token',
                idToken: 'id_token',
            },
            // a user is identified by the CID. the same email must never give access to the user of another CID.
            accountLinking: {enabled: false},
            updateAccountOnSignIn: false,
        },
        databaseHooks: {
            user: {
                create: {
                    before: async (user) => {
                        const {cid, firstName, lastName} = user as unknown as { cid: string, firstName: string, lastName: string, };

                        try {
                            return {data: await getNewUserVatusaData(cid, firstName, lastName)};
                        } catch (e) {
                            console.error('Failed to load the VATUSA data of a new user', e);
                            throw new APIError('SERVICE_UNAVAILABLE', {
                                code: 'vatusa_unavailable',
                                message: 'VATUSA is not available',
                            });
                        }
                    },
                },
                // users are only changed by the actions and updaters of this site, which use prisma directly
                update: {before: async () => false},
                delete: {before: async () => false},
            },
        },
        onAPIError: {
            errorURL: `${baseURL}/login-error`,
        },
        advanced: {
            // prisma generates the ids
            database: {generateId: false},
            // no IP addresses in the database. this also turns off the login rate limit, which all users would share
            // if the proxy did not send the address of the client.
            ipAddress: {disableIpTracking: true},
        },
    });
}

let auth: ReturnType<typeof createAuth> | undefined;

// created on the first request, because better-auth needs the secret and the docker image is built without one
export const getAuth = () => auth ??= createAuth();
