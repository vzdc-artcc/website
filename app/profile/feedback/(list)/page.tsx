import React from 'react';
import prisma from "@/lib/db";
import {
    Box,
    Button,
    Card,
    CardContent,
    IconButton,
    Rating,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography
} from "@mui/material";
import Link from "next/link";
import {KeyboardArrowLeft, Visibility} from "@mui/icons-material";
import {verifyPagePermission} from "@/lib/permissions";

export default async function Page() {

    const session = await verifyPagePermission();

    const feedback = await prisma.feedback.findMany({
        where: {
            controllerId: session.user.id,
            status: "RELEASED",
        },
        select: {
            id: true,
            submittedAt: true,
            controllerPosition: true,
            rating: true,
        },
        orderBy: {
            submittedAt: 'desc'
        },
    });

    return (
        <Box>
            <Link href="/profile/overview" style={{color: 'inherit',}}>
                <Button color="inherit" startIcon={<KeyboardArrowLeft/>} sx={{mb: 2,}}>Profile</Button>
            </Link>
            <Card>
                <CardContent>
                    <Typography variant="h5">Your Feedback</Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Submitted</TableCell>
                                    <TableCell>Position Staffed</TableCell>
                                    <TableCell>Rating</TableCell>
                                    <TableCell>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {feedback.map(feedback => (
                                    <TableRow key={feedback.id}>
                                        <TableCell>{feedback.submittedAt.toDateString()}</TableCell>
                                        <TableCell>{feedback.controllerPosition}</TableCell>
                                        <TableCell><Rating readOnly value={feedback.rating}/></TableCell>
                                        <TableCell>
                                            <Tooltip title="View Feedback">
                                                <Link href={`/profile/feedback/${feedback.id}`}
                                                      style={{color: 'inherit',}}>
                                                    <IconButton>
                                                        <Visibility/>
                                                    </IconButton>
                                                </Link>
                                            </Tooltip>

                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </CardContent>
            </Card>
        </Box>

    );
}