import React from 'react';
import prisma from "@/lib/db";
import {Card, CardContent, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {getDuration} from "@/lib/date";
import {getRating} from "@/lib/vatsim";

export default async function HomeOnlineAtc() {
    const onlineAtc = await prisma.controllerPosition.findMany({
        where: {
            active: true,
        },
        select: {
            position: true,
            start: true,
            log: {
                select: {
                    user: {
                        select: {
                            cid: true,
                            firstName: true,
                            lastName: true,
                            rating: true,
                        },
                    },
                },
            },
        },
    });

    if (onlineAtc.length === 0) {
        return <Typography>No controllers online</Typography>;
    }

    return (
        <Stack direction="column" spacing={1}>
            {onlineAtc.map(position => (
                <Card elevation={0} key={position.position + position.log.user.cid}>
                    <CardContent>
                        <Stack direction="row" spacing={1} sx={{
                            justifyContent: "space-between"
                        }}>
                            <Typography>{position.position}</Typography>
                            <Typography>{getDuration(position.start, new Date())}</Typography>
                        </Stack>
                        <Link href={`/controllers/${position.log.user.cid}`}
                              style={{textDecoration: 'none', color: 'inherit',}}>
                            <Typography
                                variant="subtitle2">{position.log.user.firstName} {position.log.user.lastName} - {getRating(position.log.user.rating)}</Typography>
                        </Link>
                    </CardContent>
                </Card>
            ))}
        </Stack>
    );
}
