'use client';
import React from 'react';
import {Certification, CertificationOption, CertificationType, SoloCertification} from "@/generated/prisma/browser";
import {FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography} from "@mui/material";
import Link from "next/link";
import {saveCertifications} from "@/actions/certifications";
import {toast} from "react-toastify";
import {getIconForCertificationOption} from "@/lib/certification";
import FormSaveButton from "@/components/Form/FormSaveButton";

export default function CertificationForm({cid, certificationTypes, certifications, soloCertifications}: {
    cid: string,
    certificationTypes: CertificationType[],
    certifications: Certification[],
    soloCertifications: SoloCertification[]
}) {

    const handleSubmit = async (formData: FormData) => {
        const dossier = formData.get('dossier') as string;
        if (!dossier?.trim()) {
            toast('Dossier entry is required!', {type: 'error',});
            return;
        }

        // only the changed certifications are sent. certifications with a solo endorsement are disabled and not sent.
        const changes = certificationTypes
            .filter((certificationType) => !soloCertifications.some((solo) => solo.certificationTypeId === certificationType.id))
            .map((certificationType) => ({
                certificationTypeId: certificationType.id,
                certificationOption: formData.get(certificationType.id) as CertificationOption || "NONE",
                current: getCertificationForType(certifications, certificationType)?.certificationOption,
            }))
            .filter(({certificationOption, current}) => certificationOption !== current)
            .map(({certificationTypeId, certificationOption}) => ({certificationTypeId, certificationOption}));

        const {errors} = await saveCertifications(cid, changes, dossier);
        if (errors) {
            toast(errors.map((e) => e.message).join('. '), {type: 'error',});
            return;
        }
        toast(`Certifications for '${cid}' saved successfully!`, {type: 'success',});
    }

    const getCertificationForType = (certifications: Certification[], certificationType: CertificationType) => {
        return certifications.find((certification) => certification.certificationTypeId === certificationType.id);
    }

    return (
        <form action={handleSubmit}>
            <Stack direction="column" spacing={2} sx={{mt: 2,}}>
                {certificationTypes.length === 0 &&
                    <Typography sx={{
                        textAlign: "center"
                    }}>No certification types found. Create certification types <Link
                        href="/admin/certification-types" style={{color: 'inherit',}}>here</Link>.</Typography>}
                {certificationTypes.map((certificationType) => {
                    const soloCertification = soloCertifications.find(
                        (soloCert) => soloCert.certificationTypeId === certificationType.id
                    );
                    const isSolo = Boolean(soloCertification);
                    return (
                        <FormControl key={certificationType.id} fullWidth>
                            <InputLabel id={certificationType.id + 'label'}>{certificationType.name}</InputLabel>
                            <Select
                                variant="filled"
                                labelId={certificationType.id + 'label'}
                                id={certificationType.id}
                                defaultValue={isSolo ? 'SOLO' : getCertificationForType(certifications, certificationType)?.certificationOption || ''}
                                label="Certification"
                                name={certificationType.id}
                                disabled={isSolo}>
                                {certificationType.certificationOptions.map((certificationOption) => (
                                    <MenuItem key={certificationOption} value={certificationOption}>
                                        <Stack direction="row" spacing={1} sx={{
                                            alignItems: "center"
                                        }}>
                                            {getIconForCertificationOption(certificationOption)}
                                            <Typography>
                                                {certificationOption}
                                            </Typography>
                                        </Stack>
                                    </MenuItem>
                                ))}
                                {isSolo && <MenuItem value="SOLO">
                                    <Stack direction="row" spacing={1} sx={{
                                        alignItems: "center"
                                    }}>
                                        {getIconForCertificationOption('SOLO')}
                                        <Typography>
                                            SOLO (revoke solo to change)
                                        </Typography>
                                    </Stack>
                                </MenuItem>}
                            </Select>
                        </FormControl>
                    );
                })}
                {certificationTypes.length > 0 &&
                    <TextField variant="filled" fullWidth label="Dossier Entry*" name="dossier"/>}
                {certificationTypes.length > 0 &&
                    <FormSaveButton />}
            </Stack>

        </form>
    );
}