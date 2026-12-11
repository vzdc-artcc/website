'use client';
import React, {useState} from 'react';
import {Button} from "@mui/material";
import {updateInterest} from "@/actions/trainingAssignment";
import {toast} from "react-toastify";

export default function TrainingAssignmentToggleExpressInterestButton({requestId, hasAlreadyExpressedInterest,}: {
    requestId: string,
    hasAlreadyExpressedInterest?: boolean,
}) {

    const [loading, setLoading] = useState(false);

    const handleToggleExpressInterest = async () => {
        setLoading(true);
        await updateInterest(requestId, !hasAlreadyExpressedInterest);
        toast(`Expression of interest ${hasAlreadyExpressedInterest ? 'removed' : 'saved'} successfully!`, {type: 'success'});
        setLoading(false);
    }

    return (
        <Button variant="contained" size="small" disabled={loading}
                onClick={handleToggleExpressInterest}>{hasAlreadyExpressedInterest ? 'Remove Expression of Interest' : 'Express Interest'}</Button>
    );

}
