import React from 'react';
import CidWatermark from "@/components/Watermark/CidWatermark";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isTrainingStaff);

    return (
        <CidWatermark>
            {children}
        </CidWatermark>
    );
}
