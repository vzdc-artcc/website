'use client';
import React from 'react';
import {SoloCertification} from "@/generated/prisma/browser";
import {deleteSolo} from "@/actions/solo";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function SoloCertificationDeleteButton({soloCertification,}: { soloCertification: Pick<SoloCertification, 'id'>, }) {
    return (
        <ConfirmDeleteButton label="Delete Solo Endorsement"
                             warningMessage="Deleting this will revoke the solo from VATUSA and locally.  Click again to confirm."
                             successMessage="Solo deleted successfully!"
                             onDelete={() => deleteSolo(soloCertification.id)}/>
    );
}
