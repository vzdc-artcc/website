'use client';
import React from 'react';
import {Autocomplete, FormControl, Grid, InputLabel, MenuItem, Select, TextField} from "@mui/material";
import {CertificationType} from "@/generated/prisma/browser";
import {DateTimePicker, LocalizationProvider} from "@mui/x-date-pickers";
import {AdapterDayjs} from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import FormSaveButton from "@/components/Form/FormSaveButton";
import {addSolo} from "@/actions/solo";
import {toast} from "react-toastify";
import {useRouter} from "next/navigation";
import type {UserOption} from "@/lib/user";

export default function SoloForm({controllers, certificationTypes,}: {
    controllers: UserOption[],
    certificationTypes: Pick<CertificationType, 'id' | 'name'>[],
}) {

    const router = useRouter();
    const [controller, setController] = React.useState<UserOption | null>(null);


    const handleSubmit = async (formData: FormData) => {

        const res = await addSolo(formData);
        if (res?.errors) {
            toast(res.errors.map((e) => e.message).join(".  "), {type: 'error'});
            return;
        }

        toast('Solo endorsement added', {type: 'success'});
        router.push('/training/solos');
    };

    return (
        (<LocalizationProvider dateAdapter={AdapterDayjs}>
            <form action={handleSubmit}>
                <Grid container columns={2} spacing={2}>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Autocomplete
                            renderInput={(params) => <TextField {...params} label="Controller"/>}
                            options={controllers}
                            getOptionLabel={(option) => option.firstName + ' ' + option.lastName}
                            getOptionKey={(option) => option.id}
                            onChange={(event, value) => setController(value)}
                            fullWidth
                        />
                        <input type="hidden" name="controller" value={controller?.id || ''}/>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <FormControl fullWidth>
                            <InputLabel id="ct-select-label">Certification Type</InputLabel>
                            <Select
                                labelId="ct-select-label"
                                id="ct-select"
                                label="Certification Type"
                                name="certificationType"
                                required
                                variant="filled">
                                {certificationTypes.map((certificationType) => (
                                    <MenuItem key={certificationType.id}
                                              value={certificationType.id}>{certificationType.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <TextField fullWidth variant="filled" name="position" label="Position" required/>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <DateTimePicker ampm={false} name="expires" defaultValue={dayjs(new Date()).add(1, "month")}/>
                    </Grid>
                    <Grid size={2}>
                        <FormSaveButton/>
                    </Grid>
                </Grid>
            </form>
        </LocalizationProvider>)
    );
}