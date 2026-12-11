import React from 'react';
import {Card, CardContent, IconButton, Stack, Tooltip, Typography} from "@mui/material";
import ProfileEditCard from "@/components/Profile/ProfileEditCard";
import {ArrowBack} from "@mui/icons-material";
import Link from "next/link";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission();

    if (session.user.noEditProfile) {
        return (
            <Card>
                <CardContent>
                    <Stack direction="column" spacing={2}>
                        <Typography variant="h4">Edit Profile</Typography>
                        <Typography variant="body1">You are not allowed to edit your profile.</Typography>
                    </Stack>
                </CardContent>
            </Card>
        );
    }

    const {user} = session;

    return (
        <Stack direction="column" spacing={2}>
            <Stack direction="row" spacing={2} sx={{
                alignItems: "center"
            }}>
                <Link href="/profile/overview" style={{color: 'inherit',}}>
                    <Tooltip title="Go Back">
                        <IconButton color="inherit">
                            <ArrowBack fontSize="large"/>
                        </IconButton>
                    </Tooltip>
                </Link>
                <Typography variant="h4">Edit Profile</Typography>
            </Stack>
            <ProfileEditCard user={{
                id: user.id,
                cid: user.cid,
                fullName: user.fullName,
                rating: user.rating,
                timezone: user.timezone,
                preferredName: user.preferredName,
                bio: user.bio,
                operatingInitials: user.operatingInitials,
                newEventNotifications: user.newEventNotifications,
            }}/>
        </Stack>
    );
}