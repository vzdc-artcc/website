import React from 'react';
import {Box, Button} from "@mui/material";
import {KeyboardArrowLeft} from "@mui/icons-material";
import CardSkeleton from "@/components/Loading/CardSkeleton";
import TableSkeleton from "@/components/Loading/TableSkeleton";

export default function Loading() {
    return (
        <Box>
            <Button color="inherit" startIcon={<KeyboardArrowLeft/>} sx={{mb: 2,}}>Profile</Button>
            <CardSkeleton title="Your Previous Events">
                <TableSkeleton headers={['Event', 'Position Time', 'Requested Position', 'Final Position']}/>
            </CardSkeleton>
        </Box>
    );
}
