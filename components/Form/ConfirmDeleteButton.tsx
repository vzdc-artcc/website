'use client';
import React, {useState} from 'react';
import {IconButton, Tooltip} from "@mui/material";
import {Delete} from "@mui/icons-material";
import {GridActionsCellItem} from "@mui/x-data-grid";
import {toast} from "react-toastify";
import {useRouter} from "next/navigation";
import {useDataTableRefresh} from "@/components/DataTable/DataTable";

// the first click shows the warning, the second click deletes
export default function ConfirmDeleteButton({
                                                label,
                                                warningMessage,
                                                successMessage,
                                                onDelete,
                                                variant = 'grid',
                                                redirectTo,
                                                small,
                                                disabled,
                                            }: {
    label: string,
    warningMessage: string,
    successMessage: string,
    onDelete: () => Promise<unknown>,
    variant?: 'grid' | 'icon',
    redirectTo?: string,
    small?: boolean,
    disabled?: boolean,
}) {

    const [clicked, setClicked] = useState(false);
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const refreshTable = useDataTableRefresh();

    const handleClick = async () => {
        if (!clicked) {
            toast(warningMessage, {type: 'warning'});
            setClicked(true);
            return;
        }

        setLoading(true);
        try {
            // actions that refuse the delete return {errors}
            const errors = ((await onDelete()) as { errors?: { message: string }[] } | undefined)?.errors;
            if (errors?.length) {
                toast(errors.map((e) => e.message).join('. '), {type: 'error'});
                setClicked(false);
                setLoading(false);
                return;
            }
            toast(successMessage, {type: 'success'});
            if (redirectTo) {
                router.replace(redirectTo);
            } else {
                await refreshTable?.();
            }
        } catch {
            toast('Something went wrong while deleting.  Please try again.', {type: 'error'});
        }
        setClicked(false);
        setLoading(false);
    }

    const icon = <Delete fontSize={small ? 'small' : undefined} color={clicked ? 'warning' : 'inherit'}/>;

    if (variant === 'icon') {
        return (
            <Tooltip title={label}>
                <span>
                    <IconButton size={small ? 'small' : undefined} onClick={handleClick}
                                disabled={disabled || loading}>
                        {icon}
                    </IconButton>
                </span>
            </Tooltip>
        );
    }

    return (
        <Tooltip title={label}>
            <GridActionsCellItem
                icon={icon}
                label={label}
                onClick={handleClick}
                disabled={disabled || loading}
            />
        </Tooltip>
    );
}
