import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import FeedbackCard from "@/components/Feedback/FeedbackCard";
import {Box, Button} from "@mui/material";
import Link from "next/link";
import {KeyboardArrowLeft} from "@mui/icons-material";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    const session = await verifyPagePermission();

    const params = await props.params;

    const {id} = params;

    const feedback = await prisma.feedback.findUnique({
        where: {
            id: id,
            controllerId: session.user.id,
            status: "RELEASED",
        },
        include: {
            controller: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });

    if (!feedback) {
        notFound();
    }

    return (
        <Box>
            <Link href="/profile/feedback" style={{color: 'inherit',}}>
                <Button color="inherit" startIcon={<KeyboardArrowLeft/>} sx={{mb: 2,}}>All feedback</Button>
            </Link>
            <FeedbackCard feedback={feedback}/>
        </Box>
    );
}