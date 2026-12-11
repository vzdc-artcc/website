'use client';
import React from 'react';
import {deleteCertificationType} from "@/actions/certificationTypes";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function CertificationTypeDeleteButton({certificationType}: {
    certificationType: { id: string, name: string, },
}) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Certification Type"
                             warningMessage={`Deleting '${certificationType.name}' will remove this certification from ALL controllers and remove all solo endorsements.  Click again to confirm.`}
                             successMessage={`Certification type '${certificationType.name}' deleted successfully!`}
                             onDelete={() => deleteCertificationType(certificationType.id)}/>
    );
}
