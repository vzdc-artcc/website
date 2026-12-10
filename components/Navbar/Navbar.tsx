import React from 'react';
import {AppBar, Box, Stack, Toolbar} from "@mui/material";
import ColorModeSwitcher from "@/components/Navbar/ColorModeSwitcher";
import NavButtons from "@/components/Navbar/NavButtons";
import LoginButton from "@/components/Navbar/LoginButton";
import {getSession} from "@/lib/permissions";
import RootSidebar from "@/components/Sidebar/RootSidebar";
import AppPickerMenu from "@/components/AppPicker/AppPickerMenu";
import NavbarLogo from "@/components/Navbar/NavbarLogo";

export default async function Navbar() {

    const session = await getSession();
    const user = session ? {
        fullName: session.user.fullName,
        rating: session.user.rating,
        roles: session.user.roles,
        staffPositions: session.user.staffPositions,
        controllerStatus: session.user.controllerStatus,
        teamspeakUid: session.user.teamspeakUid,
    } : null;

    return (
        <AppBar position="sticky" color="inherit" variant="outlined">
            <Toolbar disableGutters>
                <Stack direction="row" sx={{
                    alignItems: "center"
                }}>
                    <RootSidebar user={user}/>
                    <NavbarLogo/>
                    <Box sx={{display: {xs: 'none', xl: 'flex',},}}>
                        <NavButtons/>
                    </Box>
                </Stack>
                <span style={{flexGrow: 1,}}></span>
                <Box sx={{mr: 2,}}>
                    <ColorModeSwitcher/>
                    <AppPickerMenu/>
                    <Box sx={{display: {xs: 'none', sm: 'inline-block',},}}>
                        <LoginButton user={user}/>
                    </Box>
                </Box>
            </Toolbar>
        </AppBar>
    );
}