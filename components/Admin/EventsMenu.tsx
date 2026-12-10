import {CalendarMonth, Home, Insights, ListAlt, QuestionAnswer, RecentActors} from "@mui/icons-material";
import React, {cache} from "react";
import {ListItemIcon, ListItemText} from "@mui/material";
import prisma from "@/lib/db";
import MenuWrapper from "./MenuWrapper";
import AdminListItemButton from "@/components/Admin/AdminListItemButton";
import MenuBadge from "@/components/Admin/MenuBadge";
import StaffPositionName from "@/components/Admin/StaffPositionName";

// the admin layout renders the menu twice (drawer and permanent sidebar), so the count is loaded once per request
const getStaffingRequests = cache(() => prisma.staffingRequest.count());

export default function EventMenu() {
    return (
        <MenuWrapper title="Events Administration" subheadings={[<StaffPositionName key="ec" position="EC"/>]}>
            <AdminListItemButton href="/events/admin/overview">
                <ListItemIcon>
                    <Home/>
                </ListItemIcon>
                <ListItemText primary="Overview"/>
            </AdminListItemButton>
            <AdminListItemButton href="/events/admin/events">
                <ListItemIcon>
                    <CalendarMonth/>
                </ListItemIcon>
                <ListItemText primary="Events"/>
            </AdminListItemButton>
            <AdminListItemButton href="/events/admin/event-presets">
                <ListItemIcon>
                    <RecentActors/>
                </ListItemIcon>
                <ListItemText primary="Event Position Presets"/>
            </AdminListItemButton>
            <AdminListItemButton href="/events/admin/controller">
                <ListItemIcon>
                    <Insights/>
                </ListItemIcon>
                <ListItemText primary="Controller Statistics"/>
            </AdminListItemButton>
            <AdminListItemButton href="/events/admin/staffing-requests">
                <ListItemIcon>
                    <MenuBadge count={getStaffingRequests()}>
                        <QuestionAnswer/>
                    </MenuBadge>
                </ListItemIcon>
                <ListItemText primary="Staffing Requests"/>
            </AdminListItemButton>
            <AdminListItemButton href="/events/admin/logs">
                <ListItemIcon>
                    <ListAlt/>
                </ListItemIcon>
                <ListItemText primary="Logs"/>
            </AdminListItemButton>
        </MenuWrapper>
    )
}