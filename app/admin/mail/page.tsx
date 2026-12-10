import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import MailForm from "@/components/Mail/MailForm";
import {isStaff, verifyPagePermission} from "@/lib/permissions";
import {getMailRecipients} from "@/lib/mailGroups";

export default async function Page() {
    await verifyPagePermission(isStaff);

    const {users, groups} = await getMailRecipients();

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" sx={{mb: 2,}}>Send Mass Email</Typography>
                <MailForm allUsers={users} groups={groups}/>
            </CardContent>
        </Card>
    );
}
