import {getAuth} from "@/auth/auth";

// better-auth has many more endpoints than this site needs, like changing or deleting the own user and password logins.
// only these are reachable, so an endpoint that an update adds stays closed too.
const ALLOWED_PATHS = [
    '/api/auth/sign-in/social',
    '/api/auth/callback/vatsim',
    '/api/auth/sign-out',
];

const handler = async (request: Request) => {
    if (!ALLOWED_PATHS.includes(new URL(request.url).pathname)) {
        return new Response('Not Found', {status: 404});
    }

    return getAuth().handler(request);
}

export {handler as GET, handler as POST}
