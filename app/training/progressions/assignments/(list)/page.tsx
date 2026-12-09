import React from 'react';
import {Button, Card, CardContent, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {Add} from "@mui/icons-material";
import ProgressionAssignmentsTable from "@/components/ProgressionAssignment/ProgressionAssignmentsTable";
import {isStaff, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    const allowEdit = isStaff(session.user);

    return (
        <Card>
            <CardContent>
                <Stack
                    direction="row"
                    spacing={2}
                    sx={{
                        justifyContent: "space-between",
                        mb: 2
                    }}>
                    <Stack direction="column" spacing={1}>
                        <Typography variant="h5">Progression Assignments</Typography>
                    </Stack>
                    {allowEdit && <Link href="/training/progressions/assignments/new">
                        <Button variant="contained" size="large" startIcon={<Add/>}>Assign Progression</Button>
                    </Link>}
                </Stack>
                <ProgressionAssignmentsTable allowEdit={allowEdit}/>
            </CardContent>
        </Card>
    );

}