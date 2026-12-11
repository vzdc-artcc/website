'use client';
import React from 'react';
import type {ControllerOption, FormUser} from "@/lib/user";
import FeedbackForm from "@/components/Feedback/FeedbackForm";
import {GoogleReCaptchaProvider} from "react-google-recaptcha-v3";

const RECAPTCHA_KEY = process.env.NEXT_PUBLIC_GOOGLE_CAPTCHA_SITE_KEY || '';

function FeedbackFormWrapper({controllers, user}: { controllers: ControllerOption[], user: FormUser }) {
    return (
        <GoogleReCaptchaProvider reCaptchaKey={RECAPTCHA_KEY}>
            <FeedbackForm controllers={controllers} user={user}/>
        </GoogleReCaptchaProvider>
    );
}

export default FeedbackFormWrapper;