import React, {cache} from 'react';
import {ListItemIcon, ListItemText} from "@mui/material";
import {
    AccessTime,
    AddModerator,
    AirplanemodeActive,
    Badge as BadgeIcon,
    BarChart,
    CellTower,
    DeleteSweep,
    EmojiPeople,
    Feedback,
    FiberNew,
    Folder,
    Home,
    ListAlt,
    MilitaryTech,
    Report,
    Send,
    Task,
    ViewCompact
} from "@mui/icons-material";
import prisma from "@/lib/db";
import MenuWrapper from './MenuWrapper';
import AdminListItemButton from "@/components/Admin/AdminListItemButton";
import MenuBadge from "@/components/Admin/MenuBadge";
import StaffPositionName from "@/components/Admin/StaffPositionName";

// the admin layout renders the menu twice (drawer and permanent sidebar), so each count is loaded once per request.
// the links do not wait for them: each badge and the ATM and DATM names stream in on their own.
const getPendingVisitorApplications = cache(() => prisma.visitorApplication.count({
    where: {
        status: "PENDING",
    },
}));

const getPendingFeedback = cache(() => prisma.feedback.count({
    where: {
        status: "PENDING",
    },
}));

const getOpenIncidents = cache(() => prisma.incidentReport.count({
    where: {
        closed: false,
    },
}));

const getPendingLoas = cache(() => prisma.lOA.count({
    where: {
        status: "PENDING",
    },
}));

export default function AdminMenu() {
    return (
        <MenuWrapper
            title="Facility Administration"
            subheadings={[
                <StaffPositionName key="atm" position="ATM"/>,
                <StaffPositionName key="datm" position="DATM"/>,
            ]}
        >
            <AdminListItemButton href="/admin/overview">
                <ListItemIcon>
                    <Home/>
                </ListItemIcon>
                <ListItemText primary="Overview"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/airports">
                <ListItemIcon>
                    <AirplanemodeActive/>
                </ListItemIcon>
                <ListItemText primary="Airports"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/certification-types">
                <ListItemIcon>
                    <MilitaryTech/>
                </ListItemIcon>
                <ListItemText primary="Certification Types"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/purge-assistant">
                <ListItemIcon>
                    <DeleteSweep/>
                </ListItemIcon>
                <ListItemText primary="Purge Assistant"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/oi-matrix">
                <ListItemIcon>
                    <ViewCompact/>
                </ListItemIcon>
                <ListItemText primary="O.I. Matrix"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/controller">
                <ListItemIcon>
                    <BadgeIcon/>
                </ListItemIcon>
                <ListItemText primary="Controller Management"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/staff">
                <ListItemIcon>
                    <AddModerator/>
                </ListItemIcon>
                <ListItemText primary="Staff Management"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/loas">
                <ListItemIcon>
                    <MenuBadge count={getPendingLoas()}>
                        <AccessTime/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="LOA Center"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/mail">
                <ListItemIcon>
                    <Send/>
                </ListItemIcon>
                <ListItemText primary="Send Email"/>
            </AdminListItemButton>
            {/*<AdminListItemButton href="/admin/discord/announcements">*/}
            {/*    <ListItemIcon>*/}
            {/*        <Chat/>*/}
            {/*    </ListItemIcon>*/}
            {/*    <ListItemText primary="Discord Announcements"/>*/}
            {/*</AdminListItemButton>*/}
            <AdminListItemButton href="/admin/visitor-applications">
                <ListItemIcon>
                    <MenuBadge count={getPendingVisitorApplications()}>
                        <Task/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Visitor Applications"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/feedback">
                <ListItemIcon>
                    <MenuBadge count={getPendingFeedback()}>
                        <Feedback/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Feedback"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/incidents">
                <ListItemIcon>
                    <MenuBadge count={getOpenIncidents()}>
                        <Report/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Incident Reports"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/files">
                <ListItemIcon>
                    <Folder/>
                </ListItemIcon>
                <ListItemText primary="File Center"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/innovation">
                <ListItemIcon>
                    <FiberNew/>
                </ListItemIcon>
                <ListItemText primary="Innovation Center"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/stats-prefixes">
                <ListItemIcon>
                    <BarChart/>
                </ListItemIcon>
                <ListItemText primary="Statistics Prefixes"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/broadcasts">
                <ListItemIcon>
                    <CellTower/>
                </ListItemIcon>
                <ListItemText primary="Broadcasts"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/welcome-messages">
                <ListItemIcon>
                    <EmojiPeople/>
                </ListItemIcon>
                <ListItemText primary="Welcome Messages"/>
            </AdminListItemButton>
            <AdminListItemButton href="/admin/logs">
                <ListItemIcon>
                    <ListAlt/>
                </ListItemIcon>
                <ListItemText primary="Logs"/>
            </AdminListItemButton>
        </MenuWrapper>
    );
}