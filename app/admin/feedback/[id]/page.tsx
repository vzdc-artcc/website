import React from 'react';
import prisma from "@/lib/db";
import {notFound} from "next/navigation";
import FeedbackCard from "@/components/Feedback/FeedbackCard";
import {isStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page(props: { params: Promise<{ id: string }> }) {
    await verifyPagePermission(isStaff);

    const params = await props.params;

    const {id} = params;

    const feedback = await prisma.feedback.findUnique({
        where: {
            id,
        },
        include: {
            controller: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                },
            },
            pilot: {
                select: {
                    cid: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                },
            },
        },
    });

    if (!feedback) {
        notFound();
    }

    return (
        <FeedbackCard feedback={feedback} admin/>
    );
}