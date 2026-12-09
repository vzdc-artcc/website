import React from 'react';
import prisma from "@/lib/db";
import {Alert, Skeleton} from "@mui/material";
import {getSession, isSeniorStaff} from "@/lib/permissions";
import StaffTasksSidebarWrapper from "@/components/Admin/StaffTasksSidebarWrapper";

export default async function StaffTasksAlert() {

    const session = await getSession();

    if (!session?.user || !isSeniorStaff(session.user)) {
        return <></>;
    }

    const [
        pendingVisitorApplications,
        pendingFeedback,
        activeIncidentReports,
        pendingLoas,
        trainingReleaseRequests,
        pendingOtsRecs,
    ] = await Promise.all([
        prisma.visitorApplication.count({
            where: {
                status: "PENDING",
            },
        }),
        prisma.feedback.count({
            where: {
                status: "PENDING",
            },
        }),
        prisma.incidentReport.count({
            where: {
                closed: false,
            },
        }),
        prisma.lOA.count({
            where: {
                status: "PENDING",
            },
        }),
        prisma.trainerReleaseRequest.count(),
        prisma.otsRecommendation.count({
            where: {
                assignedInstructorId: null,
            },
        }),
    ]);

    const pendingAdminTasks = pendingVisitorApplications + pendingFeedback + activeIncidentReports + pendingLoas;

    const pendingTrainingTasks = trainingReleaseRequests + pendingOtsRecs;

    return (
        <StaffTasksSidebarWrapper>
            {pendingAdminTasks > 0 &&
                <Alert severity="warning" sx={{my: 1,}}>
                    There {pendingAdminTasks == 1 ? 'is' : 'are'} currently <b>{pendingAdminTasks} pending senior staff
                    task{pendingAdminTasks == 1 ? '' : 's'}</b> under Facility Administration.
                </Alert>}
            {pendingTrainingTasks > 0 &&
                <Alert severity="warning" sx={{my: 1,}}>
                    There {pendingTrainingTasks == 1 ? 'is' : 'are'} currently <b>{pendingTrainingTasks} pending TA
                    task{pendingTrainingTasks == 1 ? '' : 's'}</b> under Training Administration.
                </Alert>}
        </StaffTasksSidebarWrapper>
    );
}

// the same height as one alert, so the page below does not move when the alert arrives
export function StaffTasksAlertSkeleton() {
    return (
        <StaffTasksSidebarWrapper>
            <Skeleton variant="rounded" height={48} sx={{my: 1,}}/>
        </StaffTasksSidebarWrapper>
    );
}
