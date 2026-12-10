'use client';

import {toggleEventHidden} from "@/actions/eventManagement";
import {Button} from "@mui/material";
import {toast} from "react-toastify";

export default function ToggleVisibilityButton({event}: { event: { id: string, hidden: boolean, archived: Date | null, }, }) {

    const handleClick = async () => {
        const {errors} = await toggleEventHidden(event.id);
        if (errors) {
            toast.error(errors.map((e) => e.message).join('. '));
        }
    }

    return (
        <Button variant={event.hidden ? 'contained' : 'outlined'} color={event.hidden ? 'success' : 'error'}
                onClick={handleClick} disabled={!!event.archived}>{event.hidden ? 'Show' : 'Hide'}</Button>
    );
}
