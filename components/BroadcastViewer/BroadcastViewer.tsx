import React from 'react';
import {User} from "@/types/auth";
import prisma from "@/lib/db";
import {Box, Stack, Typography} from "@mui/material";
import BroadcastDialog from "@/components/BroadcastViewer/BroadcastDialog";
import Link from "next/link";
import {FileOpen} from "@mui/icons-material";
import MarkdownContent from "@/components/Markdown/MarkdownContent";

// the broadcasts the user has not seen, and the ones they saved for later (shown again on their profile)
export default async function BroadcastViewer({user}: { user: User, }) {

    const broadcasts = await prisma.changeBroadcast.findMany({
        where: {
            OR: [
                {
                    unseenBy: {
                        some: {
                            id: user.id,
                        },
                    },
                },
                {
                    seenBy: {
                        some: {
                            id: user.id,
                        },
                    },
                },
            ],
        },
        orderBy: {
            timestamp: 'asc',
        },
        select: {
            id: true,
            title: true,
            description: true,
            file: {
                select: {
                    id: true,
                    name: true,
                },
            },
            seenBy: {
                where: {
                    id: user.id,
                },
                select: {
                    id: true,
                },
            },
        },
    });

    if (broadcasts.length === 0) {
        return null;
    }

    return (
        <BroadcastDialog broadcasts={broadcasts.map((broadcast) => ({
            id: broadcast.id,
            title: broadcast.title,
            seen: broadcast.seenBy.length > 0,
            content: (
                <>
                    <MarkdownContent>
                        {broadcast.description}
                    </MarkdownContent>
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
                </>
            ),
        }))}/>
    );
}
