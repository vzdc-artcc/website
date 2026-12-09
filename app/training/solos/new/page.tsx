import React from 'react';
import prisma from "@/lib/db";
import {Card, CardContent, Typography} from "@mui/material";
import SoloForm from "@/components/SoloCertification/SoloForm";
import ErrorCard from "@/components/Error/ErrorCard";
import {isInstructorOrWm, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Page() {
    await verifyPagePermission(isInstructorOrWm);

    const [controllers, certificationTypes] = await Promise.all([
        getRosteredUserOptions(),
        prisma.certificationType.findMany({
            where: {
                canSoloCert: true,
            },
            select: {
                id: true,
                name: true,
            },
            orderBy: {
                order: 'asc',
            },
        }),
    ]);

    if (certificationTypes.length === 0) {
        return <ErrorCard heading="Unable to grant solo endorsement"
                          message="There are no certification types that are allowed to be solo endorsed.  Create or modify the certification types to continue."/>
    }

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>New Solo Endorsement</Typography>
                <SoloForm controllers={controllers} certificationTypes={certificationTypes}/>
            </CardContent>
        </Card>
    );

}
