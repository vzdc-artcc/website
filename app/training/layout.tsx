import React, {Suspense} from 'react';
import {Stack} from "@mui/material";
import TrainingMenu from "@/components/Admin/TrainingMenu";
import {Metadata} from "next";
import AdminLayout from "@/components/Admin/AdminLayout";
import {isTrainingStaff} from "@/lib/permissions";
import DoubleBookingAlert from "@/components/TrainingAppointment/DoubleBookingAlert";

export const metadata: Metadata = {
    title: 'Training | vZDC',
    description: 'vZDC training admin page',
};

// nothing here is awaited, so the section renders right away and the alert streams in when there is one
export default function Layout({children}: { children: React.ReactNode }) {
    return (
        <AdminLayout name="Training Administration" sidebar={<TrainingMenu/>}
                     allowed={isTrainingStaff}>
            <Stack direction="column" spacing={2}>
                <Suspense fallback={null}>
                    <DoubleBookingAlert/>
                </Suspense>
                {children}
            </Stack>
        </AdminLayout>
    );
}
