import React from 'react';
import {ListItemIcon, ListItemText,} from "@mui/material";
import {Home, PersonSearch, SettingsApplications,} from "@mui/icons-material";
import MenuWrapper from './MenuWrapper';
import AdminListItemButton from "@/components/Admin/AdminListItemButton";
import StaffPositionName from "@/components/Admin/StaffPositionName";


export default function WebSystemAdminMenu() {
    return (
        <MenuWrapper
            title="Web System Administration"
            subheadings={[
                <StaffPositionName key="wm" position="WM"/>,
            ]}
        >
            <AdminListItemButton href="/web-system/overview">
                <ListItemIcon>
                    <Home/>
                </ListItemIcon>
                <ListItemText primary="Overview"/>
            </AdminListItemButton>
            <AdminListItemButton href="/web-system/discord-configs">
                <ListItemIcon>
                    <SettingsApplications/>
                </ListItemIcon>
                <ListItemText primary="Discord Configuration"/>
            </AdminListItemButton>
            <AdminListItemButton href="/web-system/user-export">
                <ListItemIcon>
                    <PersonSearch/>
                </ListItemIcon>
                <ListItemText primary="User Data Export"/>
            </AdminListItemButton>
        </MenuWrapper>
    );
}