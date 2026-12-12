import React from 'react';
import prisma from "@/lib/db";
import {Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography} from "@mui/material";
import {getRating} from "@/lib/vatsim";
import {getIconForCertificationOption} from "@/lib/certification";
import {getChips} from "@/lib/staffPositions";
import Link from "next/link";
import {requestTimeout} from "@/lib/timeout";

const VATUSA_FACILITY = process.env.VATUSA_FACILITY || 'ZDC';

type VatusaRosterMember = {
    cid: number,
    fname: string,
    lname: string,
    rating: number,
    facility: string,
    membership: 'home' | 'visit',
    roles: {
        facility: string,
        role: string,
    }[],
};

// an empty roster when VATUSA cannot be reached, so the page still shows the website's users
const fetchVatusaRoster = async (membership: string): Promise<VatusaRosterMember[]> => {
    const res = await fetch(`https://api.vatusa.net/v2/facility/${VATUSA_FACILITY}/roster/${membership}`, {
        signal: requestTimeout(),
        next: {
            revalidate: 3600,
        }
    }).catch(() => null);

    if (!res?.ok) {
        return [];
    }

    return (await res.json()).data || [];
}

export default async function RosterTable({membership, search, includeVatusa,}: {
    membership: 'home' | 'visit' | 'both',
    search?: string,
    includeVatusa?: boolean,
}) {

    const now = new Date();

    const [data, users, certificationTypes] = await Promise.all([
        includeVatusa ? fetchVatusaRoster(membership) : [],
        prisma.user.findMany({
            where: {
                controllerStatus: membership === 'both' ? undefined : membership === 'home' ? 'HOME' : 'VISITOR',
                OR: [
                    {
                        hiddenFromRoster: null,
                    },
                    {
                        hiddenFromRoster: {
                            not: true,
                        },
                    },
                ],
                AND: search ? {
                    OR: [
                        {
                            fullName: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                        {
                            preferredName: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                        {
                            cid: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    ],
                } : undefined,
            },
            select: {
                cid: true,
                firstName: true,
                lastName: true,
                preferredName: true,
                rating: true,
                controllerStatus: true,
                artcc: true,
                operatingInitials: true,
                staffPositions: true,
                certifications: {
                    select: {
                        certificationTypeId: true,
                        certificationOption: true,
                    },
                },
                soloCertifications: {
                    where: {
                        expires: {
                            gt: now,
                        },
                    },
                    select: {
                        certificationTypeId: true,
                        position: true,
                        expires: true,
                    },
                },
                _count: {
                    select: {
                        loas: {
                            where: {
                                status: 'APPROVED',
                            },
                        },
                    },
                },
            },
            orderBy: {
                fullName: 'asc',
            },
        }),
        prisma.certificationType.findMany({
            select: {
                id: true,
                name: true,
            },
            orderBy: {
                order: 'asc',
            },
        }),
    ]);

    type RosterUser = typeof users[number];

    // with the VATUSA roster, every VATUSA member is listed and matched to their user when they have one
    const controllers: { vatusa: VatusaRosterMember | null, user?: RosterUser, }[] = includeVatusa ?
        data.map((vatusaUser) => ({
            vatusa: vatusaUser,
            user: users.find((user) => user.cid === vatusaUser.cid + ''),
        })) :
        users.map((user) => ({
            vatusa: null,
            user,
        }));

    const searchLower = search?.toLowerCase();

    controllers.sort((a, b) => {
        if (a.user && b.user) {
            return (a.user.lastName || '').localeCompare((b.user.lastName || ''));
        } else if (a.user) {
            return -1;
        } else if (b.user) {
            return 1;
        } else {
            return (a.vatusa?.lname || '').localeCompare(b.vatusa?.lname || '');
        }
    });

    // the users are already searched by the database, the VATUSA members are searched here
    const shown = searchLower ? controllers.filter((controller) => controller.user ||
        controller.vatusa?.fname.toLowerCase().includes(searchLower) ||
        controller.vatusa?.lname.toLowerCase().includes(searchLower) ||
        (controller.vatusa?.cid + '').includes(searchLower)) : controllers;

    return (
        <TableContainer sx={{maxHeight: '100vh',}}>
            <Table stickyHeader size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>Controller</TableCell>
                        <TableCell>OI</TableCell>
                        {certificationTypes.map((certificationType) => (
                            <TableCell key={certificationType.id}>{certificationType.name}</TableCell>
                        ))}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {shown.length === 0 && <TableRow>
                        <TableCell colSpan={certificationTypes.length + 2}>
                            <Typography>No results found for {search}</Typography>
                        </TableCell>
                    </TableRow>}
                    {shown.map((user) => {
                        if (user.user) {
                            const {certifications, soloCertifications} = user.user;

                            return (
                                <TableRow key={user.user.cid}>
                                    <TableCell>
                                        <Link href={`/controllers/${user.user.cid}`}
                                              style={{color: 'inherit', textDecoration: 'none',}}>
                                            <Typography
                                                sx={{
                                                    fontWeight: "bold"
                                                }}>{user.user.preferredName || `${user.user.firstName} ${user.user.lastName}`}
                                                {user.user._count.loas > 0 &&
                                                    <Chip label="LOA" color="primary" size="small" sx={{ml: 1,}}/>}
                                            </Typography>
                                        </Link>
                                        <Typography
                                            variant="caption">{user.user.preferredName && `AKA ${user.user.firstName} ${user.user.lastName}`}</Typography>
                                        <Typography
                                            variant="body2">{getRating(user.user.rating)} • {user.user.cid}</Typography>
                                        {user.user.controllerStatus === "HOME" && getChips(user.user)}
                                        {user.user.controllerStatus === "VISITOR" &&
                                            <Typography>{user.user.artcc}</Typography>}
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="h5">{user.user.operatingInitials}</Typography>
                                    </TableCell>
                                    {certificationTypes.map((certificationType) => (
                                        <TableCell key={certificationType.id}>
                                            {getIconForCertificationOption(certifications.find((certification) => certification.certificationTypeId === certificationType.id)?.certificationOption || "NONE", soloCertifications.find((soloCertification) => soloCertification.certificationTypeId === certificationType.id))}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            );
                        } else if (user.vatusa) {
                            return (
                                <TableRow key={user.vatusa.cid}>
                                    <TableCell>
                                        <Typography
                                            sx={{
                                                fontWeight: "bold"
                                            }}>{user.vatusa.fname} {user.vatusa.lname}</Typography>
                                        <Typography
                                            variant="body2">{getRating(user.vatusa.rating)} • {user.vatusa.cid}</Typography>
                                        <Typography
                                            variant="subtitle2">{user.vatusa.membership === 'home' ? '' : `${user.vatusa.facility}`}</Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="h5">-</Typography>
                                    </TableCell>
                                    {certificationTypes.map((certificationType) => (
                                        <TableCell key={certificationType.id}>
                                            {getIconForCertificationOption("NONE")}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            );
                        }

                    })}
                </TableBody>
            </Table>
        </TableContainer>
    );
}