import React from 'react';
import prisma from "@/lib/db";
import {Box, Card, CardContent, Stack, Typography} from "@mui/material";
import OperatingInitialsMatrix from "@/components/OperatingInitials/OperatingInitialsMatrix";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isStaff);

    const allControllers = await prisma.user.findMany({
        where: {
            controllerStatus: {
                not: 'NONE',
            },
        },
        select: {
            operatingInitials: true,
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
            controllerStatus: true,
            rating: true,
        },
    });

    return (
        <Stack direction="column" spacing={2}>
            <Card>
                <CardContent>
                    <Typography variant="h5">Operating Initials Matrix</Typography>
                    <Box sx={{mt: 1, border: 2, borderRadius: 2, color: 'cyan',}}>
                        <Typography variant="body2" sx={{
                            textAlign: "center"
                        }}>In Use - HOME (hover/click to inspect
                            controller)</Typography>
                    </Box>
                    <Box sx={{mt: 1, border: 2, borderRadius: 2, color: 'purple',}}>
                        <Typography variant="body2" sx={{
                            textAlign: "center"
                        }}>In Use - VISITOR (hover/click to inspect
                            controller)</Typography>
                    </Box>
                    <Box sx={{mt: 1, border: 2, borderRadius: 2,}}>
                        <Typography variant="body2" sx={{
                            textAlign: "center"
                        }}>Vacant</Typography>
                    </Box>
                </CardContent>
            </Card>
            <Card>
                <CardContent>
                    <OperatingInitialsMatrix controllers={allControllers}/>
                </CardContent>
            </Card>
        </Stack>
    );

}