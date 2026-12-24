'use client';
import React, {useState} from 'react';
import {login, logout} from "@/lib/authClient";
import {
    Box,
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    ListItemIcon,
    ListItemText,
    MenuItem,
    Typography
} from "@mui/material";
import {User} from "@/types/auth";
import {
    AdminPanelSettings,
    CalendarMonth,
    Cancel,
    Class,
    Login,
    Logout,
    Person,
    Radio,
    Refresh,
    Settings,
    Web
} from "@mui/icons-material";
import NavDropdown from "@/components/Navbar/NavDropdown";
import Link from "next/link";
import {getRating} from "@/lib/vatsim";
import NavSidebarButton from "@/components/Sidebar/NavSidebarButton";
import NavButton from "@/components/Navbar/NavButton";
import NavSidebar from "@/components/Sidebar/NavSidebar";
import {usePathname} from "next/navigation";
import {refreshAccountData} from "@/actions/user";
import {toast} from "react-toastify";
import TeamspeakUidDialog from "@/components/TeamspeakUID/TeamspeakUidDialog";
import {isEventStaff, isRostered, isStaff, isTrainingStaff, isWebSystemStaff} from "@/lib/roles";

// the fields of the logged-in user the navbar shows
export type NavUser = Pick<User, 'fullName' | 'rating' | 'roles' | 'staffPositions' | 'controllerStatus' | 'teamspeakUid'>;

export default function LoginButton({user, sidebar, sidebarButtonClicked, sidebarAdminButtonClicked,}: {
    user: NavUser | null,
    sidebar?: boolean,
    sidebarButtonClicked?: () => void,
    sidebarAdminButtonClicked?: () => void,
}) {

    const [dropdownAnchor, setDropdownAnchor] = React.useState<null | HTMLElement>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [openAlert, setOpenAlert] = useState(false);
    const [openTeamspeakUidDialog, setOpenTeamspeakUidDialog] = useState(false);
    const pathname = usePathname();
    const [accepted, setAccepted] = useState(false);

    const handleRefresh = async () => {
        if (!user) return;

        const error = await refreshAccountData();
        if (error) {
            toast('Error refreshing account information.', {type: 'error'});
            return;
        }

        toast('Account information refreshed.', {type: 'success'});
    }

    const handleClick = (e: { currentTarget: HTMLElement | EventTarget | null, }) => {
        if (!user) {
            setOpenAlert(true);
        } else {
            setDropdownAnchor(e.currentTarget as HTMLElement);
            if (sidebar) {
                setSidebarOpen((prev) => !prev);
            }
        }
    };

    const handleAlertClose = () => {
        setOpenAlert(false);
        setAccepted(false);
    };

    const handleSignIn = async () => {
        const error = await login(pathname === '/login-error' ? '/' : pathname);
        if (error) toast(error, {type: 'error'});
    };

    const handleAdminLinkClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setSidebarOpen(false);
        sidebarAdminButtonClicked && sidebarAdminButtonClicked();
    };

    const closeDropdown = () => {
        setDropdownAnchor(null);
    }

    const handleLogout = async () => {
        const error = await logout(pathname);
        if (error) toast(error, {type: 'error'});
        closeDropdown();
    }

    const handleChange = () => {
        if (!accepted) {
            setAccepted(true)
        } else {
            setAccepted(false)
        }
    }

    return (
        <>
            {user && <TeamspeakUidDialog teamspeakUid={user.teamspeakUid} open={openTeamspeakUidDialog}
                                            onClose={() => setOpenTeamspeakUidDialog(false)}/>}
            {sidebar && <NavSidebarButton icon={<Person/>}
                                          text={user ? `${user.fullName} - ${getRating(user.rating)}` : 'Login'}
                                          isSidebar onClick={handleClick}/>}
            {user && <NavSidebar open={sidebarOpen} title="Account" onClose={() => setSidebarOpen(false)}>
                <Box onClick={() => {
                    setSidebarOpen(false);
                    sidebarButtonClicked && sidebarButtonClicked();
                }}>
                    {isRostered(user) &&
                        <Link href="/profile/overview" style={{textDecoration: 'none', color: 'inherit',}}>
                            <NavSidebarButton icon={<Settings/>} text="Profile"/>
                        </Link>}
                    {user && isStaff(user) &&
                        <Link href="/admin/overview" style={{textDecoration: 'none', color: 'inherit',}}
                              onClick={handleAdminLinkClick}>
                            <NavSidebarButton icon={<AdminPanelSettings/>} text="Facility Administration"/>
                        </Link>}
                    {user && isWebSystemStaff(user) &&
                        <Link href="/web-system/overview" style={{textDecoration: 'none', color: 'inherit',}}
                              onClick={handleAdminLinkClick}>
                            <NavSidebarButton icon={<Web/>} text="Web System Administration"/>
                        </Link>}
                    {user && isTrainingStaff(user) &&
                        <Link href="/training/overview" style={{textDecoration: 'none', color: 'inherit',}}
                              onClick={handleAdminLinkClick}>
                            <NavSidebarButton icon={<Class/>} text="Training Administration"/>
                        </Link>}
                    {user && isEventStaff(user) &&
                        <Link href="/events/admin/overview" style={{textDecoration: 'none', color: 'inherit',}}
                              onClick={handleAdminLinkClick}>
                        <NavSidebarButton icon={<CalendarMonth />} text="Events Administration"/>
                    </Link>}
                    {user && <NavSidebarButton icon={<Radio/>} text="TeamSpeak UID" onClick={() => {
                        setOpenTeamspeakUidDialog(true);
                    }}/>}
                    <NavSidebarButton icon={<Refresh/>} text="Refresh VATUSA Account Information"
                                      onClick={handleRefresh}/>
                    <NavSidebarButton icon={<Logout/>} text="Logout" onClick={handleLogout}/>
                </Box>
            </NavSidebar>}
            {!sidebar && <NavButton icon={null}
                                    text={user ? `${user.fullName} - ${getRating(user.rating)}` : 'Login'}
                                    isDropdown dropdownOpen={!!dropdownAnchor} onClick={handleClick}/>}
            {!sidebar && <NavDropdown open={!!dropdownAnchor} anchorElement={dropdownAnchor} onClose={closeDropdown}>
                {user && isRostered(user) &&
                    <Link href="/profile/overview" style={{textDecoration: 'none', color: 'inherit',}}>
                    <MenuItem onClick={closeDropdown}>
                        <ListItemIcon>
                            <Settings/>
                        </ListItemIcon>
                        <ListItemText>Profile</ListItemText>
                    </MenuItem>
                    </Link>}
                {user && isStaff(user) &&
                    <Link href="/admin/overview" style={{textDecoration: 'none', color: 'inherit',}}>
                        <MenuItem onClick={closeDropdown}>
                            <ListItemIcon>
                                <AdminPanelSettings/>
                            </ListItemIcon>
                            <ListItemText>Facility Administration</ListItemText>
                        </MenuItem>
                    </Link>}
                {user && isWebSystemStaff(user) &&
                    <Link href="/web-system/overview" style={{textDecoration: 'none', color: 'inherit',}}>
                        <MenuItem onClick={closeDropdown}>
                            <ListItemIcon>
                                <Web/>
                            </ListItemIcon>
                            <ListItemText>Web System Administration</ListItemText>
                        </MenuItem>
                    </Link>}
                {user && isTrainingStaff(user) &&
                    <Link href="/training/overview" style={{textDecoration: 'none', color: 'inherit',}}>
                        <MenuItem onClick={closeDropdown}>
                            <ListItemIcon>
                                <Class/>
                            </ListItemIcon>
                            <ListItemText>Training Administration</ListItemText>
                        </MenuItem>
                    </Link>}
                {user && isEventStaff(user) &&
                <Link href="/events/admin/overview" style={{textDecoration: 'none', color: 'inherit',}}>
                    <MenuItem onClick={closeDropdown}>
                        <ListItemIcon>
                            <CalendarMonth />
                        </ListItemIcon>
                        <ListItemText>Events Administration</ListItemText>
                    </MenuItem>
                </Link>}
                {user && <MenuItem onClick={() => {
                    setOpenTeamspeakUidDialog(true);
                    closeDropdown();
                }}>
                    <ListItemIcon>
                        <Radio/>
                    </ListItemIcon>
                    <ListItemText>TeamSpeak UID</ListItemText>
                </MenuItem>}
                <MenuItem onClick={handleRefresh}>
                    <ListItemIcon>
                        <Refresh/>
                    </ListItemIcon>
                    <ListItemText>Refresh VATUSA Account Information</ListItemText>
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                    <ListItemIcon>
                        <Logout/>
                    </ListItemIcon>
                    <ListItemText>Logout</ListItemText>
                </MenuItem>
            </NavDropdown>}

            <Dialog
                open={openAlert}
                onClose={handleAlertClose}
            >
                <DialogTitle>Confirm Sign In</DialogTitle>
                <DialogContent>
                    <Typography> The information contained on all pages of this website is to be used for flight simulation purposes only on the VATSIM
                        network. It is not intended nor should it be used for real world navigation. This site is not affiliated with the FAA, NATCA,
                        the actual Washington ARTCC, or any governing aviation body. All content contained herein is approved only for use on the VATSIM network.
                    </Typography>
                    <br/>
                    <FormControlLabel control={<Checkbox color="success" onClick={handleChange}/>} label={
                        <Typography>I understand that <b>we are a virtual organization</b> and do NOT have any
                            affiliation with the FAA, ZDC, or any government agency.</Typography>
                    }/>
                </DialogContent>
                <DialogActions>
                    <Button variant="contained" color="error" onClick={handleAlertClose} startIcon={<Cancel/>}>
                        Cancel
                    </Button>
                    <Button variant="contained" color="success" onClick={handleSignIn} startIcon={<Login/>} disabled={ !accepted } autoFocus>
                        Continue login
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}

