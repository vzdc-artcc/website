"use client";

import React, {useState} from "react";
import {Button, Grid} from "@mui/material";
import Form from "next/form";
import {toast} from "react-toastify";
import FormSaveButton from "../Form/FormSaveButton";
import RichMarkdownEditor from "@/components/Markdown/RichMarkdownEditor";
import {Event, EventPosition} from "@/generated/prisma/browser";
import {saveOpsPlanFreeText} from "@/actions/eventPosition";

const getInitialText = (event: Event): string => {
    if (event.opsFreeText) return event.opsFreeText;

    const configs = (event.featuredFieldConfigs ?? {}) as any;
    const legacy = configs.OPS_FREE_TEXT ?? configs.opsFreeText ?? "";
    return typeof legacy === "string" ? legacy : JSON.stringify(legacy, null, 2);
}

export default function OpsPlanFreeTextForm({
                                                admin,
                                                event,
                                                eventPosition,
                                            }: {
    admin?: boolean;
    event: Event;
    eventPosition?: EventPosition | null;
}) {
    const [text, setText] = useState<string>(() => getInitialText(event));
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (formData: FormData) => {
        if (!admin && (eventPosition || event.positionsLocked)) {
            toast.error("You do not have permission to update the OPS free text for this event.");
            return;
        }

        setSaving(true);
        try {
            formData.set("eventId", event.id);
            formData.set("opsFreeText", String(text || ""));

            const res = await saveOpsPlanFreeText(event.id, formData, admin);

            if ((res as any)?.errors) {
                const errMsg = ((res as any).errors || []).map((e: any) => e.message).join(". ");
                toast.error(errMsg || "Failed to save OPS free text.");
            } else {
                const updatedEvent = (res as any)?.event;
                if (updatedEvent && typeof updatedEvent.opsFreeText === "string") {
                    setText(updatedEvent.opsFreeText);
                }
                toast.success("OPS free text saved.");
            }
        } catch (err) {
            console.error("OpsPlanFreeTextForm.save error", err);
            toast.error("Unexpected error saving OPS free text.");
        } finally {
            setSaving(false);
        }
    };

    const saveDisabled = saving || (!admin && (eventPosition || event.positionsLocked));

    return (
        <Form action={handleSubmit}>
            <Grid container spacing={2} columns={6}>
                <Grid size={6}>
                    <RichMarkdownEditor
                        value={text}
                        onChange={setText}
                        minHeight={400}
                    />
                </Grid>
                <Grid size={6}>
                    {saveDisabled ? (
                        <Button variant="contained" disabled>
                            Save
                        </Button>
                    ) : (
                        <FormSaveButton text="Save" />
                    )}
                </Grid>
            </Grid>
        </Form>
    );
}
