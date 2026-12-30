import React from 'react';
import CidWatermark from "@/components/Watermark/CidWatermark";
import {isEventStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isEventStaff);

    return (
        <CidWatermark>
            {children}
        </CidWatermark>
    );
}
