import React from 'react';
import {Card, CardContent} from "@mui/material";
import CidWatermark from "@/components/Watermark/CidWatermark";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Layout({children}: { children: React.ReactNode }) {
    await verifyPagePermission(isTrainingStaff);

    return (
        <Card>
            <CardContent>
                <CidWatermark>
                    {children}
                </CidWatermark>
            </CardContent>
        </Card>
    );
}