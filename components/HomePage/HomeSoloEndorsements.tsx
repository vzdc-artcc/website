import React from 'react';
import prisma from "@/lib/db";
import {Card, CardContent, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {getRating} from "@/lib/vatsim";

export default async function HomeSoloEndorsements() {
    const soloCertifications = await prisma.soloCertification.findMany({
        where: {
            expires: {
                gt: new Date(),
            },
        },
        select: {
            id: true,
            position: true,
            expires: true,
            controller: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                    rating: true,
                },
            },
        },
    });

    if (soloCertifications.length === 0) {
        return <Typography>No active solo endorsements</Typography>;
    }

    return (
        <Stack direction="column" spacing={1}>
            {soloCertifications.map(solo => (
                <Card elevation={0} key={solo.id}>
                    <CardContent>
                        <Typography variant="h6">{solo.position}</Typography>
                        <Typography variant="body2">Expires {solo.expires.toDateString()}</Typography>
                        <Link href={`/controllers/${solo.controller.cid}`}
                              style={{textDecoration: 'none', color: 'inherit',}}>
                            <Typography
                                variant="subtitle2">{solo.controller.firstName} {solo.controller.lastName} - {getRating(solo.controller.rating)}</Typography>
                        </Link>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    );
}
