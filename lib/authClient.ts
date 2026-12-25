import {createAuthClient} from "better-auth/client";

// only for logging in and out. the session is read on the server with getSession (lib/permissions.ts).
export const authClient = createAuthClient();

// sends the browser to VATSIM, and back to the given path after the login. returns an error message if that fails.
export const login = async (callbackURL: string) => {
    const {error} = await authClient.signIn.social({
        provider: 'vatsim',
        callbackURL,
    });

    if (error) return 'Unable to log in. Please try again.';
}

// loads the page again, so nothing of the logged-in user stays on it. returns an error message if the logout fails.
export const logout = async (redirectTo: string) => {
    const {error} = await authClient.signOut();

    if (error) return 'Unable to log out. Please try again.';

    window.location.assign(redirectTo);
}
