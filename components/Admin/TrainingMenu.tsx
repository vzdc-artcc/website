import React, {cache} from 'react';
import {ListItemIcon, ListItemText} from "@mui/material";
import {
    Assignment,
    BorderColor,
    CalendarMonth,
    Checklist,
    Class,
    Clear,
    Home,
    ListAlt,
    LocalActivity,
    ManageSearch,
    MilitaryTech,
    People,
    PersonAdd,
    QueryStats,
    Schedule,
    School,
    ViewWeek,
    WorkspacePremium,
} from "@mui/icons-material";
import prisma from "@/lib/db";
import MenuWrapper from './MenuWrapper';
import AdminListItemButton from "@/components/Admin/AdminListItemButton";
import MenuBadge from "@/components/Admin/MenuBadge";
import StaffPositionName from "@/components/Admin/StaffPositionName";

// the admin layout renders the menu twice (drawer and permanent sidebar), so each count is loaded once per request.
// the links do not wait for them: each badge and the TA name stream in on their own.
const getSolos = cache(() => prisma.soloCertification.count());

const getRequests = cache((controllerStatus: "HOME" | "VISITOR") => prisma.trainingAssignmentRequest.count({
    where: {student: {controllerStatus}},
}));

const getReleases = cache(() => prisma.trainerReleaseRequest.count());

const getUnassignedOts = cache(() => prisma.otsRecommendation.count({
    where: {
        assignedInstructorId: null,
    },
}));

export default function TrainingMenu() {
    return (
        <MenuWrapper title="Training Administration" subheadings={[<StaffPositionName key="ta" position="TA"/>]}>
            <AdminListItemButton href="/training/overview">
                <ListItemIcon>
                    <Home/>
                </ListItemIcon>
                <ListItemText primary="Overview"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/your-students">
                <ListItemIcon>
                    <School/>
                </ListItemIcon>
                <ListItemText primary="Your Students & Schedule"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/sessions">
                <ListItemIcon>
                    <LocalActivity/>
                </ListItemIcon>
                <ListItemText primary="Training Sessions"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/history">
                <ListItemIcon>
                    <ManageSearch/>
                </ListItemIcon>
                <ListItemText primary="Training History"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/calendar">
                <ListItemIcon>
                    <CalendarMonth/>
                </ListItemIcon>
                <ListItemText primary="Training Calendar"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/appointments">
                <ListItemIcon>
                    <Schedule/>
                </ListItemIcon>
                <ListItemText primary="Training Appointments"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/ots">
                <ListItemIcon>
                    <MenuBadge count={getUnassignedOts()}>
                        <BorderColor/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="OTS Recommendations"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/assignments">
                <ListItemIcon>
                    <People/>
                </ListItemIcon>
                <ListItemText primary="Training Assignments"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/requests/man-request">
                <ListItemIcon>
                    <PersonAdd/>
                </ListItemIcon>
                <ListItemText primary="Manual Trainer Request"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/requests/home">
                <ListItemIcon>
                    <MenuBadge count={getRequests("HOME")}>
                        <PersonAdd/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Home Requests"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/requests/visit">
                <ListItemIcon>
                    <MenuBadge count={getRequests("VISITOR")}>
                        <PersonAdd/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Visitor Requests"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/releases">
                <ListItemIcon>
                    <MenuBadge count={getReleases()}>
                        <Clear/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Trainer Release Requests"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/controller">
                <ListItemIcon>
                    <MilitaryTech/>
                </ListItemIcon>
                <ListItemText primary="Certifications"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/solos">
                <ListItemIcon>
                    <MenuBadge count={getSolos()}>
                        <WorkspacePremium/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Solo Endorsements"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/lessons">
                <ListItemIcon>
                    <Class/>
                </ListItemIcon>
                <ListItemText primary="Lessons"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/indicators">
                <ListItemIcon>
                    <Checklist/>
                </ListItemIcon>
                <ListItemText primary="Performance Indicators"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/progressions">
                <ListItemIcon>
                    <ViewWeek/>
                </ListItemIcon>
                <ListItemText primary="Progressions"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/progressions/assignments">
                <ListItemIcon>
                    <Assignment/>
                </ListItemIcon>
                <ListItemText primary="Progression Assignments"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/statistics">
                <ListItemIcon>
                    <QueryStats/>
                </ListItemIcon>
                <ListItemText primary="Training Statistics"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/logs">
                <ListItemIcon>
                    <ListAlt/>
                </ListItemIcon>
                <ListItemText primary="Logs"/>
            </AdminListItemButton>
        </MenuWrapper>
    );
}
