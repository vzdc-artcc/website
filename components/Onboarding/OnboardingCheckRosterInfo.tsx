'use client';
import React, {useEffect, useState} from 'react';
import {OnboardingStepProps} from "@/components/Onboarding/Onboarding";
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Grid,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography
} from "@mui/material";
import {ArrowBack, Check, Close, InfoOutlined} from "@mui/icons-material";
import {formatZuluDate} from "@/lib/date";
import {fetchCertifications} from "@/actions/certifications";
import {CertificationOption} from "@/generated/prisma/enums";
import {getIconForCertificationOption} from "@/lib/certification";
import OnboardingLoading from "@/components/Onboarding/OnboardingLoading";

export default function OnboardingCheckRosterInfo({user, moveNext, moveBack}: OnboardingStepProps) {
    const [noResponse, setNoResponse] = useState(false);
    const [certifications, setCertifications] = useState<{
        certification: string,
        status: CertificationOption,
    }[] | null>(null);

    useEffect(() => {
        setTimeout(() => {
            fetchCertifications(user.cid).then((certs) => {
                setCertifications(certs);
            });
        }, 1000);
    }, [user]);

    return (
        <>
            <Dialog fullWidth maxWidth="md" open={noResponse} onClose={() => setNoResponse(false)}>
                <DialogTitle>Roster information not correct?</DialogTitle>
                <DialogContent>
                    <DialogContentText>If you just joined the facility, it might take up to 24 hours to be automatically
                        issued an unrestricted certification (if applicable). Some certifications must be manually
                        adjusted according to the GOAP and the Training Order, which could take
                        longer. Situations where certifications could be manually changed are below. Note that this list
                        is not exhaustive.</DialogContentText>
                    <ul>
                        <li><DialogContentText>Controllers transferring into the facility with previous training on
                            record.</DialogContentText></li>
                        <li><DialogContentText>Controllers rejoining the facility after an extended period of
                            inactivity.</DialogContentText></li>
                        <li><DialogContentText>Visiting controllers rejoining the facility that have had previous
                            membership with the facility.</DialogContentText></li>
                    </ul>
                    <DialogContentText>If your roster information is still incorrect after five days, contact
                        staff.</DialogContentText>
                    <br/>
                    <DialogContentText><b>Do not continue to the next step until your roster information is completely
                        correct.</b></DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button size="small" variant="contained" onClick={() => setNoResponse(false)}>Ok</Button>
                </DialogActions>
            </Dialog>
            <Stack direction="column" spacing={2} sx={{width: '100%',}}>
                <Typography variant="h5">Is this information correct?</Typography>
                <Grid container columns={2} spacing={2}>
                    <Grid size={{xs: 2, md: 1,}}>
                        <Typography sx={{fontWeight: 'bold',}}>Roster Status</Typography>
                        <Typography>{user.controllerStatus}</Typography>
                    </Grid>
                    <Grid size={{xs: 2, md: 1,}}>
                        <Typography sx={{fontWeight: 'bold',}}>Facility Join Date <Tooltip
                            title="Since suspension, if applicable"><InfoOutlined
                            fontSize="inherit"/></Tooltip></Typography>
                        <Typography>{formatZuluDate(user.joinDate)}</Typography>
                    </Grid>
                    <Grid size={2}>
                        <OnboardingLoading show={!certifications} size={35}>
                            {certifications?.length === 0 &&
                                <Typography>No certifications found; contact the web team.</Typography>}
                            {certifications && certifications.length > 0 && (
                                <TableContainer>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Certification</TableCell>
                                                <TableCell align="right">Status <Tooltip
                                                    title="Hover certification for extra information"><InfoOutlined
                                                    fontSize="inherit"/></Tooltip></TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {certifications.map((cert, i) => (
                                                <TableRow key={i}>
                                                    <TableCell component="th" scope="row">
                                                        <Typography variant="body2">{cert.certification}</Typography>
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        {getIconForCertificationOption(cert.status)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            )}
                        </OnboardingLoading>
                    </Grid>
                </Grid>
            </Stack>
            <Box>
                <Button variant="outlined" color="inherit" startIcon={<ArrowBack/>} onClick={moveBack}
                        sx={{mr: 2,}}>Back</Button>
                <Button variant="contained" startIcon={<Close/>} onClick={() => setNoResponse(true)}
                        sx={{mr: 2,}}>No</Button>
                <Button variant="contained" startIcon={<Check/>} onClick={moveNext}>Yes</Button>
            </Box>
        </>

    );

}