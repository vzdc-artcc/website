'use client';
import React from 'react';
import {Delete} from "@mui/icons-material";
import {Button} from "@mui/material";
import {deleteSuaRequest} from "@/actions/sua";
import {toast} from "react-toastify";
import {useRouter} from "next/navigation";

export default function SuaRequestDeleteButton({suaRequest}: { suaRequest: { id: string, } }) {

    const router = useRouter();

    const handleDelete = async () => {
        const {errors} = await deleteSuaRequest(suaRequest.id);

        if (errors) {
            toast.error(errors.map((e) => e.message).join('. '));
            return;
        }

        toast.success("SUA request deleted successfully!");
        router.push('/');
    }

    return (
        <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<Delete/>}
            onClick={handleDelete}
        >Delete</Button>
    );
}