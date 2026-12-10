'use client';

import {toggleEventArchived} from "@/actions/eventManagement";
import {Button} from "@mui/material";
import {toast} from "react-toastify";

export default function ArchiveToggleButton({event}: { event: { id: string, archived: Date | null, }, }) {

    const handleClick = async () => {
        const {errors} = await toggleEventArchived(event.id);
        if (errors) {
            toast.error(errors.map((e) => e.message).join('. '));
        }
    }

    return (
        <Button
            variant="outlined"
            color={event.archived ? 'info' : 'warning'}
            onClick={handleClick}>
            {event.archived ? 'Un-Archive' : 'Archive'}
        </Button>
    );
}
