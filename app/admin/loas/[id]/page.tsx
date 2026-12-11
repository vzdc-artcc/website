import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import {Card, CardContent, Chip, Grid, Stack, Typography} from "@mui/material";
import LoaDecisionForm from "@/components/LOA/LOADecisionForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";
import {getStatusColor} from "@/lib/status";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {id} = params;

    const loa = await prisma.lOA.findUnique({
        where: {
            id,
        },
        include: {
            user: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });

    if (!loa) {
        notFound();
    }


    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={2} sx={{
                    alignItems: "center"
                }}>
                    <Typography variant="h5">Leave of Absence</Typography>
                    <Chip label={loa.status} color={getStatusColor(loa.status)}/>
                </Stack>
                <Typography
                    variant="subtitle2">{loa.user.firstName} {loa.user.lastName} ({loa.user.cid})</Typography>
                <Grid container spacing={2} columns={2} sx={{mt: 2, mb: 4,}}>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">Start</Typography>
                        <Typography variant="body2">{loa.start.toDateString()}</Typography>
                    </Grid>
                    <Grid
                        size={{
                            xs: 2,
                            md: 1
                        }}>
                        <Typography variant="subtitle2">End</Typography>
                        <Typography variant="body2">{loa.end.toDateString()}</Typography>
                    </Grid>
                    <Grid size={2}>
                        <Typography variant="subtitle2">Reason for LOA</Typography>
                        <Typography variant="body2">{loa.reason}</Typography>
                    </Grid>
                    {loa.status === "PENDING" && <Grid size={2}>
                        <LoaDecisionForm loaId={loa.id}/>
                    </Grid>}
                </Grid>
            </CardContent>
        </Card>
    );
}