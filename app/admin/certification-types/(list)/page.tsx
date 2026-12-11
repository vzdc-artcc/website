import React from 'react';
import {
    Box,
    Button,
    Card,
    CardContent,
    IconButton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from "@mui/material";
import prisma from "@/lib/db";
import {Add, Block, Edit, Reorder} from "@mui/icons-material";
import Link from "next/link";
import CertificationTypeDeleteButton from "@/components/CertificationTypes/CertificationTypeDeleteButton";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {
    await verifyPagePermission(isStaff);

    const certificationTypes = await prisma.certificationType.findMany({
        orderBy: {
            order: 'asc',
        },
        select: {
            id: true,
            name: true,
            canSoloCert: true,
            _count: {
                select: {
                    soloCertifications: true,
                },
            },
        },
    });

    return (
        <Card>
            <CardContent>
                <Stack direction={{xs: 'column', md: 'row',}} spacing={2} sx={{
                    justifyContent: "space-between"
                }}>
                    <Typography variant="h5">Certification Types</Typography>
                    <Box>
                        <Link href="/admin/certification-types/order" style={{color: 'inherit',}}>
                            <Button variant="outlined" color="inherit" size="small" startIcon={<Reorder/>}
                                    sx={{mr: 1,}}>Order</Button>
                        </Link>
                        <Link href="/admin/certification-types/new">
                            <Button variant="contained" size="large" startIcon={<Add/>}>New Certification Type</Button>
                        </Link>
                    </Box>
                </Stack>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Name</TableCell>
                                <TableCell>Active Solo Endorsements</TableCell>
                                <TableCell>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {certificationTypes.map((certificationType) => (
                                <TableRow key={certificationType.id}>
                                    <TableCell>{certificationType.name}</TableCell>
                                    <TableCell>{certificationType.canSoloCert ? certificationType._count.soloCertifications :
                                        <Block/>}</TableCell>
                                    <TableCell>
                                        <Link href={`/admin/certification-types/edit/${certificationType.id}`}
                                              style={{color: 'inherit',}}>
                                            <IconButton>
                                                <Edit/>
                                            </IconButton>
                                        </Link>
                                        <CertificationTypeDeleteButton certificationType={{id: certificationType.id, name: certificationType.name,}}/>
                                    </TableCell>
                                </TableRow>
                            ))
                            }
                        </TableBody>
                    </Table>
                </TableContainer>

            </CardContent>
        </Card>
    );
}