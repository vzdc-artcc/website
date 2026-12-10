"use client";

import React, {useEffect, useState} from "react";
import {Autocomplete, Box, Button, Divider, Grid, TextField, Typography} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import {fetchAllUsers} from "@/actions/eventPosition";
import {User} from "@/generated/prisma/browser";
import Form from "next/form";
import {toast} from "react-toastify";
import FormSaveButton from "../Form/FormSaveButton";
import {saveOpsPlan} from "@/actions/opsPlan";


export default function OpsPlanForm({ admin, currentUser, event, eventPosition }: any) {
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [user, setUser] = useState<string>(event.opsPlannerId ?? event.opsPlanner?.id ?? currentUser.id ?? '');
    const [fieldConfigs, setFieldConfigs] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState<boolean>(false);

    const featuredFields: string[] = Array.isArray(event?.featuredFields) ? event.featuredFields : [];
    const hasFeaturedFields = featuredFields.length > 0;

    useEffect(() => {
        const initial: Record<string, string> = {};

        const configs = (event as any)?.featuredFieldConfigs || {};

        featuredFields.forEach((f: string) => {
            const keyUpper = (f || '').toString().toUpperCase();

            let value: any = undefined;
            if (configs && typeof configs === 'object') {
                if (Object.prototype.hasOwnProperty.call(configs, keyUpper)) {
                    value = configs[keyUpper];
                } else if (Object.prototype.hasOwnProperty.call(configs, f)) {
                    value = configs[f];
                }
            }

            if (value === undefined || value === null) {
                initial[f] = '';
            } else if (typeof value === 'string') {
                initial[f] = value;
            } else {
                try {
                    initial[f] = JSON.stringify(value);
                } catch {
                    initial[f] = String(value);
                }
            }
        });

        setFieldConfigs(initial);
    }, [event?.id, event?.featuredFields, (event as any)?.featuredFieldConfigs]);

    useEffect(() => {
        setUser(event.opsPlannerId ?? event.opsPlanner?.id ?? currentUser.id ?? '');
    }, [event?.id, event?.opsPlannerId, event?.opsPlanner?.id, currentUser.id]);


    useEffect(() => {
        if (admin) {
            fetchAllUsers().then((users) => setAllUsers(users as User[]));
        }
    }, [admin]);

    const handleSubmit = async (formData: FormData) => {
        if (!admin && (eventPosition || event.positionsLocked)) return;

        setSaving(true);
        try {
            formData.set('userId', user);
            formData.set('eventId', event.id);
            formData.set('featuredFieldConfigs', JSON.stringify(fieldConfigs));

            const { errors } = await saveOpsPlan(event.id, formData, admin);

            if (errors) {
                toast.error(errors.map((error) => error.message).join('.  '));
                return;
            }

            toast.success('OPS Plan saved successfully.');
        } catch (err) {
            console.error(err);
            toast.error('An unexpected error occurred while saving.');
        } finally {
            setSaving(false);
        }
    };

    const saveDisabled = saving || (!admin && (eventPosition || event.positionsLocked));

    return (
        <Form action={handleSubmit}>
            <Grid container columns={6} spacing={2}>
                { admin && (
                    <Grid size={6}>
                        <Autocomplete
                            options={allUsers}
                            getOptionLabel={(option) => `${option.firstName} ${option.lastName} - ${getRating(option.rating)} (${option.cid})`}
                            value={allUsers.find((u) => u.id === user) || null}
                            onChange={(event, newValue) => {
                                setUser(newValue ? newValue.id : '');
                            }}
                            renderInput={(params) => <TextField {...params} label="Event Planner" />}
                        />
                    </Grid>
                )}

                { hasFeaturedFields && (
                    <Grid size={6}>
                        <Divider />
                    </Grid>
                ) }

                { hasFeaturedFields ? (
                    featuredFields.map((field: string) => (
                        <Grid size={2} key={field}>
                            <TextField
                                fullWidth
                                variant="outlined"
                                label={`${field} configuration`}
                                value={fieldConfigs[field] ?? ''}
                                onChange={(e) =>
                                    setFieldConfigs((prev) => ({ ...prev, [field]: e.target.value }))
                                }
                                helperText={`Enter configuration for featured field "${field}"`}
                            />
                        </Grid>
                    ))
                ) : (
                    <Grid size={6}>
                        <Box sx={{ p: 2, borderRadius: 1, bgcolor: "background.paper", boxShadow: 1 }}>
                            <Typography variant="h6">No featured fields</Typography>
                            <Typography
                                variant="body2"
                                sx={{
                                    color: "text.secondary",
                                    mt: 1
                                }}>
                                This event does not have any featured fields configured. Add featured fields on the event configuration page to display per-field options here.
                            </Typography>
                        </Box>
                    </Grid>
                )}

                <Grid size={6} sx={{display: 'flex', justifyContent: 'flex-start', mt: 2}}>
                    { saveDisabled ? (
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
