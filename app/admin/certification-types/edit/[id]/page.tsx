import React from 'react';
import {notFound} from "next/navigation";
import prisma from "@/lib/db";
import {Box, Card, CardContent, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import Link from "next/link";
import {ArrowBack} from "@mui/icons-material";
import CertificationTypeForm from "@/components/CertificationTypes/CertificationTypeForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {id} = params;

    const certificationType = await prisma.certificationType.findUnique({
        where: {
            id,
        },
    });

    if (!certificationType) {
        notFound();
    }


    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{
                    alignItems: "center"
                }}>
                    <Link href="/admin/certification-types" style={{color: 'inherit',}}>
                        <Tooltip title="Go Back">
                            <IconButton color="inherit">
                                <ArrowBack fontSize="large"/>
                            </IconButton>
                        </Tooltip>
                    </Link>
                    <Typography variant="h5">Edit Certification Type</Typography>
                </Stack>
                <Box sx={{mt: 1,}}>
                    <CertificationTypeForm certificationType={certificationType}/>
                </Box>
            </CardContent>
        </Card>
    );
}