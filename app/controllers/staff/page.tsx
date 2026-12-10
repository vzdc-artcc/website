import React, {ReactNode} from 'react';
import prisma from "@/lib/db";
import {
    Card,
    CardContent,
    Grid,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import {Metadata} from "next";
import MatrixName from "@/components/Misc/MatrixName";
import {Role, StaffPosition} from "@/generated/prisma/client";
import {getChips} from "@/lib/staffPositions";

export const metadata: Metadata = {
    title: 'Staff | vZDC',
    description: 'vZDC staff page, get to know vZDC Staff!',
};

const VATUSA_FACILITY = process.env.VATUSA_FACILITY;

export default async function Page() {

    // everyone with a staff position or a training role, split up below
    const staff = await prisma.user.findMany({
        where: {
            OR: [
                {
                    staffPositions: {
                        isEmpty: false,
                    },
                },
                {
                    roles: {
                        hasSome: ['INSTRUCTOR', 'MENTOR'],
                    },
                },
            ],
        },
        select: {
            id: true,
            firstName: true,
            lastName: true,
            rating: true,
            roles: true,
            staffPositions: true,
        },
        orderBy: {
            lastName: 'asc',
        },
    });

    const withPosition = (position: StaffPosition) => staff.filter((user) => user.staffPositions.includes(position));
    const withRole = (role: Role) => staff.filter((user) => user.roles.includes(role));

    const [atm] = withPosition('ATM');
    const [datm] = withPosition('DATM');
    const [ta] = withPosition('TA');
    const [fe] = withPosition('FE');
    const [wm] = withPosition('WM');
    const [ec] = withPosition('EC');
    const atas = withPosition('ATA');
    const awms = withPosition('AWM');
    const afes = withPosition('AFE');
    const aecs = withPosition('AEC');
    const instructors = withRole('INSTRUCTOR');
    const mentors = withRole('MENTOR');
    const fcs = withPosition('FC');
    const eps = withPosition('EP');

    return (
        (<Grid container columns={12} spacing={2}>
            <Grid size={12}>
                <Card>
                    <CardContent>
                        <Typography variant="h6">{VATUSA_FACILITY} Staff</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="subtitle2">Air Traffic Manager (ATM)</Typography>
                        <Typography variant="h3">{atm?.firstName} {atm?.lastName}</Typography>
                        <Typography>atm@vzdc.org</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="subtitle2">Deputy Air Traffic Manager (DATM)</Typography>
                        <Typography variant="h3">{datm?.firstName} {datm?.lastName}</Typography>
                        <Typography>datm@vzdc.org</Typography>
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6,
                    lg: 3
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="subtitle2">Training Administrator (TA)</Typography>
                        <Typography variant="h4">{ta?.firstName} {ta?.lastName}</Typography>
                        <Typography>ta@vzdc.org</Typography>
                        <Typography variant="subtitle2" sx={{mt: 4,}}>Assistant Training Administrators
                            (ATAs)</Typography>
                        {getAssistantTable(atas)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6,
                    lg: 3
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="subtitle2">Event Coordinator (EC)</Typography>
                        <Typography variant="h4">{ec?.firstName} {ec?.lastName}</Typography>
                        <Typography>ec@vzdc.org</Typography>
                        <Typography variant="subtitle2" sx={{mt: 4,}}>Assistant Event Coordinators (AECs)</Typography>
                        {getAssistantTable(aecs)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6,
                    lg: 3
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="subtitle2">Facility Engineer (FE)</Typography>
                        <Typography variant="h4">{fe?.firstName} {fe?.lastName}</Typography>
                        <Typography>fe@vzdc.org</Typography>
                        <Typography variant="subtitle2" sx={{mt: 4,}}>Assistant Facility Engineers (AFEs)</Typography>
                        {getAssistantTable(afes)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6,
                    lg: 3
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="subtitle2">Webmaster (WM)</Typography>
                        <MatrixName firstName={wm?.firstName ?? ''} lastName={wm?.lastName ?? ''}/>
                        <Typography>wm@vzdc.org</Typography>
                        <Typography variant="subtitle2" sx={{mt: 4,}}>Assistant Webmasters (AWMs)</Typography>
                        {getAssistantTable(awms)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="h6">Instructors</Typography>
                        {getAssistantTable(instructors)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                    md: 6
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="h6">Mentors</Typography>
                        {getAssistantTable(mentors)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="h6">Financial Committee</Typography>
                        {getAssistantTable(fcs, "Staff Position(s)", getChips)}
                    </CardContent>
                </Card>
            </Grid>
            <Grid
                size={{
                    xs: 12,
                }}>
                <Card sx={{height: '100%',}}>
                    <CardContent>
                        <Typography variant="h6">Event Planners</Typography>
                        {getAssistantTable(eps, "Staff Position(s)", getChips)}
                    </CardContent>
                </Card>
            </Grid>
        </Grid>)
    );

}

type StaffUser = {
    id: string,
    firstName: string | null,
    lastName: string | null,
    rating: number,
    staffPositions: StaffPosition[],
};

const getAssistantTable = (users: StaffUser[], extraColumnName?: string, extraColumn?: (user: StaffUser) => ReactNode) => {
    return users.length > 0 ? (
        <TableContainer sx={{maxHeight: 600}}>
            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>Name</TableCell>
                        <TableCell>Rating</TableCell>
                        {extraColumnName && <TableCell>{extraColumnName}</TableCell>}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {users.map(user => (
                        <TableRow key={user.id}>
                            <TableCell>{user.firstName} {user.lastName}</TableCell>
                            <TableCell>{getRating(user.rating)}</TableCell>
                            {extraColumn && <TableCell>{extraColumn(user)}</TableCell>}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableContainer>
    ) : (<Typography variant="caption">N/A</Typography>);
}
