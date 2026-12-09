import React from 'react';
import {Button, Card, CardContent, Stack, Typography} from "@mui/material";
import Link from "next/link";
import {Add} from "@mui/icons-material";
import TrainingProgressionTable from "@/components/TrainingProgression/TrainingProgressionTable";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission(isTrainingStaff);

    return session?.user && (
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
                        <Typography variant="h5">Training Progressions</Typography>
                    </Stack>
                    {session?.user.roles.includes("STAFF") && <Link href="/training/progressions/new">
                        <Button variant="contained" size="large" startIcon={<Add/>}>New Progression</Button>
                    </Link>}
                </Stack>
                <TrainingProgressionTable allowEdit={session?.user.roles.includes("STAFF")}/>
            </CardContent>
        </Card>
    );
}