import React from 'react';
import {Button, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {Home} from "@mui/icons-material";
import {Metadata} from "next";

export const metadata: Metadata = {
    title: 'Login Failed | vZDC',
    description: 'vZDC login error page',
    robots: {index: false},
};

const MESSAGES: Record<string, string> = {
    access_denied: 'The login was cancelled at VATSIM.',
    email_not_found: 'VATSIM did not share your email address with us. Please log in again and allow access to it.',
    account_not_linked: 'Your email address already belongs to another user of this website. Please contact the staff.',
    vatusa_unavailable: 'We could not load your account from VATUSA. Please try again in a few minutes.',
    state_mismatch: 'The login took too long or was started in another browser. Please try again.',
    state_not_found: 'The login took too long or was started in another browser. Please try again.',
};

export default async function Page(props: { searchParams: Promise<{ error?: string | string[], }> }) {
    const {error} = await props.searchParams;
    const message = typeof error === 'string' && Object.hasOwn(MESSAGES, error) ? MESSAGES[error] : 'Something went wrong. Please try again.';

    return (
        <Stack direction="column" spacing={2} sx={{
            alignItems: "center"
        }}>
            <Typography variant="h4">Login failed</Typography>
            <Typography sx={{textAlign: 'center',}}>{message}</Typography>
            <Link href="/">
                <Button variant="contained" size="large" startIcon={<Home/>}>Home</Button>
            </Link>
        </Stack>
    );
}
