'use client';
import React, {useState} from 'react';
import {WelcomeMessages} from "@/generated/prisma/browser";
import Form from "next/form";
import {Box, Stack, Typography} from "@mui/material";
import RichMarkdownEditor from "@/components/Markdown/RichMarkdownEditor";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {updateWelcomeMessages} from "@/actions/welcome-messages";
import {toast} from "react-toastify";

export default function WelcomeMessagesForm({existing}: { existing?: WelcomeMessages }) {

    const [homeText, setHomeText] = useState(existing?.homeText || '');
    const [visitorText, setVisitorText] = useState(existing?.visitorText || '');

    const handleSubmit = async () => {
        await updateWelcomeMessages(homeText, visitorText);
        toast.success("Welcome messages updated successfully!");
    }

    return (
        <Form action={handleSubmit}>
            <Stack direction="column" spacing={2}>
                <Box>
                    <Typography variant="subtitle1" gutterBottom>New Home Controller Message:</Typography>
                    <RichMarkdownEditor
                        value={homeText}
                        onChange={(d) => setHomeText(d)}
                    />
                </Box>
                <Box>
                    <Typography variant="subtitle1" gutterBottom>New Visiting Controller Message:</Typography>
                    <RichMarkdownEditor
                        value={visitorText}
                        onChange={(d) => setVisitorText(d)}
                    />
                </Box>
                <Box>
                    <FormSaveButton/>
                </Box>
            </Stack>
        </Form>
    );
}