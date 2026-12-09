import React from 'react';
import {Box, Card, CardContent, Stack, Typography} from "@mui/material";
import CidForm from "@/components/Form/CidForm";
import prisma from "@/lib/db";
import {User} from "next-auth";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";


export default async function Layout({children}: { children: React.ReactNode, }) {
    await verifyPagePermission(isTrainingStaff);

    const controllers = await prisma.user.findMany({
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
        },
        where: {
            controllerStatus: {
                not: 'NONE',
            },
        },
    });
    
    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5">Controller Training History</Typography>
                    <Box sx={{my: 2,}}>
                        <CidForm basePath="/training/history" controllers={controllers as User[]}/>
                    </Box>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    {children}
                </CardContent>
            </Card>
        </Stack>
    );
}