import React from 'react';
import prisma from "@/lib/db";
import {Box, Button, Card, CardContent, Grid, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {FileOpen, KeyboardArrowLeft} from "@mui/icons-material";
import MarkdownContent from "@/components/Markdown/MarkdownContent";
import {formatZuluDate} from "@/lib/date";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission();

    const broadcasts = await prisma.changeBroadcast.findMany({
        where: {
            OR: [
                {
                    agreedBy: {
                        some: {
                            id: session.user.id,
                        },
                    },
                },
                {
                    seenBy: {
                        some: {
                            id: session.user.id,
                        },
                    },
                },
                {
                    unseenBy: {
                        some: {
                            id: session.user.id,
                        },
                    },
                },
            ],
        },
        include: {
            file: {
                select: {
                    id: true,
                    name: true,
                },
            },
            agreedBy: {
                where: {
                    id: session.user.id,
                },
                select: {
                    id: true,
                },
            },
        },
        orderBy: {
            timestamp: 'desc',
        },
    });

    return (
        <Box>
            <Link href="/profile/overview" style={{color: 'inherit',}}>
                <Button color="inherit" startIcon={<KeyboardArrowLeft/>} sx={{mb: 2,}}>Profile</Button>
            </Link>
            <Card>
                <CardContent>
                    <Typography variant="h5">Facility Broadcasts</Typography>
                    <Typography variant="caption" gutterBottom>Facility broadcasts are automatically deleted a few
                        months after they are published.</Typography>
                    <Grid container columns={4} spacing={2} sx={{mt: 2,}}>
                        {broadcasts.map((broadcast) => (
                            <Grid key={broadcast.id} size={{xs: 4, md: 2, xl: 1}}>
                                <Card variant="outlined" sx={{
                                    height: '100%',
                                    borderColor: broadcast.agreedBy.length > 0 ? undefined : 'red',
                                }}>
                                    <CardContent sx={{maxHeight: 300, overflow: 'auto',}}>
                                        <Typography variant="caption">{formatZuluDate(broadcast.timestamp)}</Typography>
                                        <Typography variant="h6" gutterBottom>{broadcast.title}</Typography>
                                        <MarkdownContent>{broadcast.description}</MarkdownContent>
                                        {broadcast.file && (
                                            <Box sx={{mt: 2,}}>
                                                <Link href={`/publications/${broadcast.file.id}`} target="_blank"
                                                      style={{color: 'inherit',}}>
                                                    <Stack direction="row" spacing={1} sx={{
                                                        alignItems: "center"
                                                    }}>
                                                        <FileOpen/>
                                                        <Typography variant="subtitle2">
                                                            {broadcast.file.name}
                                                        </Typography>
                                                    </Stack>
                                                </Link>
                                            </Box>
                                        )}
                                    </CardContent>
                                </Card>
                            </Grid>
                        ))}
                    </Grid>
                </CardContent>
            </Card>
        </Box>
    );
}