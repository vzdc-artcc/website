import 'server-only';

import {cache} from "react";
import prisma from "@/lib/db";

// the section menus show these as badges and the senior staff alert adds them up, so a request that shows both
// (and the admin layout, which renders its menu twice) counts each one once

export const getPendingVisitorApplications = cache(() => prisma.visitorApplication.count({
    where: {
        status: "PENDING",
    },
}));

export const getPendingFeedback = cache(() => prisma.feedback.count({
    where: {
        status: "PENDING",
    },
}));

export const getOpenIncidents = cache(() => prisma.incidentReport.count({
    where: {
        closed: false,
    },
}));

export const getPendingLoas = cache(() => prisma.lOA.count({
    where: {
        status: "PENDING",
    },
}));

export const getTrainerReleaseRequests = cache(() => prisma.trainerReleaseRequest.count());

export const getUnassignedOtsRecommendations = cache(() => prisma.otsRecommendation.count({
    where: {
        assignedInstructorId: null,
    },
}));
