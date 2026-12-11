'use client';
import React, {useState} from 'react';
import {updateOperatingInitials} from "@/actions/user";
import {getRating} from "@/lib/vatsim";
import {
    Autocomplete,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    TextField,
    Tooltip,
    Typography
} from "@mui/material";
import Link from "next/link";
import {toast} from "react-toastify";

type MatrixController = {
    id: string,
    cid: string,
    firstName: string | null,
    lastName: string | null,
    rating: number,
    controllerStatus: string,
    operatingInitials: string | null,
};

const allPossibleOperatingInitials = Array.from({length: 26 * 26}, (_, i) => {
    const first = String.fromCharCode(65 + Math.floor(i / 26));
    const second = String.fromCharCode(65 + i % 26);
    return first + second;
});

const cellSize = {xs: 4, sm: 3, md: 2, lg: 1,};

// every pair of letters, with the controller using it. vacant initials open one shared dialog to assign them.
export default function OperatingInitialsMatrix({controllers}: { controllers: MatrixController[], }) {

    const [assigning, setAssigning] = useState<string | null>(null);
    const [userId, setUserId] = useState<string>('');

    const byInitials = new Map(controllers.filter((c) => c.operatingInitials).map((c) => [c.operatingInitials, c]));

    const close = () => {
        setAssigning(null);
        setUserId('');
    }

    const handleSubmit = async () => {
        const user = controllers.find((u) => u.id === userId);

        if (!user || !assigning) return;

        const error = await updateOperatingInitials(user.id, assigning);

        if (error) {
            toast.error(error);
            return;
        }

        toast.success(`Successfully assigned ${assigning} to ${user.firstName} ${user.lastName}`);
        close();
    }

    return (
        <>
            <Grid container columns={26} spacing={1}>
                {allPossibleOperatingInitials.map((initials) => {
                    const inUse = byInitials.get(initials);
                    return (
                        <Grid key={initials} size={cellSize}>
                            {inUse ?
                                <Tooltip title={`${inUse.firstName} ${inUse.lastName} - ${inUse.cid}`}>
                                    <Link href={`/admin/controller/${inUse.cid}`} target="_blank"
                                          style={{textDecoration: 'none',}}>
                                        <Box sx={{
                                            border: 2,
                                            borderRadius: 2,
                                            color: inUse.controllerStatus === "HOME" ? 'cyan' : 'purple',
                                        }}>
                                            <Typography variant="body2" sx={{
                                                textAlign: "center"
                                            }}>{initials}</Typography>
                                        </Box>
                                    </Link>
                                </Tooltip> :
                                <Box sx={{border: 2, borderRadius: 2, cursor: 'pointer',}}
                                     onClick={() => setAssigning(initials)}>
                                    <Typography variant="body2" sx={{
                                        textAlign: "center"
                                    }}>{initials}</Typography>
                                </Box>}
                        </Grid>
                    );
                })}
            </Grid>
            <Dialog open={!!assigning} onClose={close}>
                <DialogTitle>Assign Operating Initials - {assigning}</DialogTitle>
                <DialogContent>
                    <Autocomplete
                        options={controllers}
                        getOptionLabel={(option) => `${option.firstName} ${option.lastName} - ${getRating(option.rating)} (${option.cid})`}
                        value={controllers.find((u) => u.id === userId) || null}
                        onChange={(event, newValue) => {
                            setUserId(newValue ? newValue.id : '');
                        }}
                        renderInput={(params) => <TextField {...params} label="Controller"/>}/>
                </DialogContent>
                <DialogActions>
                    <Button onClick={close}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained">Assign</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
