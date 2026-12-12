import 'server-only';
import {requestTimeout} from "@/lib/timeout";

// the site key is read the same way as the client (inlined at build time), so the forms only need a token when they can get one
const RECAPTCHA_KEY = process.env.NEXT_PUBLIC_GOOGLE_CAPTCHA_SITE_KEY || '';
const {GOOGLE_CAPTCHA_SECRET_KEY} = process.env;

// recaptcha tokens can only be verified once, so this is done on the server by the action that submits the form.
// if recaptcha is not configured (local development), the check is skipped.
export const validateCaptcha = async (token?: string) => {
    if (!RECAPTCHA_KEY || !GOOGLE_CAPTCHA_SECRET_KEY) {
        return true;
    }

    if (!token) {
        return false;
    }

    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        signal: requestTimeout(),
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `secret=${GOOGLE_CAPTCHA_SECRET_KEY}&response=${encodeURIComponent(token)}`,
    });

    const data = await response.json();

    return !!data.success && data.score >= 0.7;
}
