import React from 'react';
import {Card, CardContent, Typography} from "@mui/material";
import OtsRecommendationForm from "@/components/OtsRecommendation/OtsRecommendationForm";
import {isTrainingStaff, verifyPagePermission} from "@/lib/permissions";
import {getRosteredUserOptions} from "@/lib/user";

export default async function Page() {
    await verifyPagePermission(isTrainingStaff);

    const users = await getRosteredUserOptions();

    return (
        <Card>
            <CardContent>
                <Typography variant="h5" gutterBottom>New OTS Recommendation</Typography>
                <OtsRecommendationForm allStudents={users}/>
            </CardContent>
        </Card>
    );

}
