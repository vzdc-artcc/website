import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import prisma from "@/lib/db";
import StatisticsPrefixesForm from "@/components/StatisticsPrefixes/StatisticsPrefixesForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isStaff);

    const prefixes = await prisma.statisticsPrefixes.findFirst();

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>Statistics Prefixes</Typography>
                <StatisticsPrefixesForm prefixes={prefixes || undefined}/>
            </CardContent>
        </Card>
    );
}