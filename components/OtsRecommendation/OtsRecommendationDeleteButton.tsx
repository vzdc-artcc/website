'use client';
import React from 'react';
import {OtsRecommendation} from "@/generated/prisma/browser";
import {deleteOtsRec} from "@/actions/ots";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function OtsRecommendationDeleteButton({rec}: { rec: Pick<OtsRecommendation, 'id'>, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Recommendation"
                             warningMessage="The student and instructor will receive an email regarding this deletion.  Click again to confirm."
                             successMessage="Recommendation deleted successfully!"
                             onDelete={() => deleteOtsRec(rec.id)}/>
    );
}
