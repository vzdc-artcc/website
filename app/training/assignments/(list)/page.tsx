import React from 'react';
import {Button, Card, CardContent, Stack, Typography} from "@mui/material";
import TrainingAssignmentTable from "@/components/TrainingAssignment/TrainingAssignmentTable";
import {Add} from "@mui/icons-material";
import Link from "next/link";
import {isTaOrAtaOrWm, isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    const manageMode = isTaOrAtaOrWm(session.user);

    return (
        <Card>
            <CardContent>
                <Stack direction="row" spacing={1} sx={{
                    justifyContent: "space-between"
                }}>
                    <Typography variant="h5">Trainer Assignments</Typography>
                    {manageMode && <Link href="/training/assignments/new" passHref>
                        <Button variant="contained" startIcon={<Add/>}>Manual Training Assignment</Button>
                    </Link>}
                </Stack>
                <TrainingAssignmentTable manageMode={manageMode} timezone={session.user.timezone}/>
            </CardContent>
        </Card>
    );
}