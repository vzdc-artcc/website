import React from 'react';
import prisma from "@/lib/db";
import ProfileEditCard from "@/components/Profile/ProfileEditCard";
import {notFound} from "next/navigation";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {profileEditSelect} from "@/lib/user";

export default async function Page(props: { params: Promise<{ cid: string }> }) {
    await verifyPagePermission(isTrainingStaff);

    const params = await props.params;

    const user = await prisma.user.findUnique({
        where: {
            cid: params.cid,
        },
        select: profileEditSelect,
    });

    if (!user) {
        notFound();
    }

    return (
        <ProfileEditCard user={user} admin/>
    );
}
