import React, {cache, Suspense} from 'react';
import {Badge, ListItemIcon, ListItemText, Skeleton} from "@mui/material";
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

// the admin layout renders the menu twice (drawer and permanent sidebar) and every badge reads the counts, so they are loaded once per request.
// the links do not wait for them: each badge and the TA name stream in on their own.
const getMenuData = cache(() => Promise.all([
    prisma.soloCertification.count(),
    prisma.trainingAssignmentRequest.count({
        where: {student: {controllerStatus: "HOME"}},
    }),
    prisma.trainingAssignmentRequest.count({
        where: {student: {controllerStatus: "VISITOR"}},
    }),
    prisma.trainerReleaseRequest.count(),
    prisma.user.findFirst({
        where: {
            staffPositions: {
                has: "TA",
            },
        },
        select: {
            firstName: true,
            lastName: true,
        },
    }),
    prisma.otsRecommendation.count({
        where: {
            assignedInstructorId: null,
        },
    }),
]));

type MenuCount = 'solos' | 'homeRequests' | 'visitorRequests' | 'releases' | 'ots';

async function TrainingMenuBadge({count, children}: { count: MenuCount, children: React.ReactNode, }) {
    const [solos, homeRequests, visitorRequests, releases, , ots] = await getMenuData();
    const counts = {solos, homeRequests, visitorRequests, releases, ots};

    return (
        <Badge color="primary" badgeContent={counts[count]}>
            {children}
        </Badge>
    );
}

// the badge overlays the icon, so the icon alone is shown until the count arrives
function MenuBadge({count, children}: { count: MenuCount, children: React.ReactNode, }) {
    return (
        <Suspense fallback={children}>
            <TrainingMenuBadge count={count}>{children}</TrainingMenuBadge>
        </Suspense>
    );
}

async function TrainingAdministratorName() {
    const [, , , , ta] = await getMenuData();
    return `TA: ${ta ? `${ta.firstName} ${ta.lastName || 'N/A'}` : 'N/A'}`;
}

export default function TrainingMenu() {
    return (
        <MenuWrapper title="Training Administration" subheadings={[
            <Suspense key="ta" fallback={<Skeleton width={140}/>}>
                <TrainingAdministratorName/>
            </Suspense>,
        ]}>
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
                    <MenuBadge count="ots">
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
                    <MenuBadge count="homeRequests">
                        <PersonAdd/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Home Requests"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/requests/visit">
                <ListItemIcon>
                    <MenuBadge count="visitorRequests">
                        <PersonAdd/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Visitor Requests"/>
            </AdminListItemButton>
            <AdminListItemButton href="/training/releases">
                <ListItemIcon>
                    <MenuBadge count="releases">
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
                    <MenuBadge count="solos">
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
