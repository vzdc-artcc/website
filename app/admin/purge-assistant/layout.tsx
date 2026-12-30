import React from 'react';
import CidWatermark from "@/components/Watermark/CidWatermark";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isStaff);

    return (
        <CidWatermark>
            {children}
        </CidWatermark>
    );
}
