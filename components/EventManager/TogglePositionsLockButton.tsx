'use client';

import {togglePositionsLocked} from "@/actions/eventPosition";
import {Button} from "@mui/material";

export default function TogglePositionsLockButton({event}: {
    event: { id: string, positionsLocked: boolean, archived: Date | null, hidden: boolean, },
}) {
    return (
        <Button variant={event.positionsLocked ? 'contained' : 'outlined'}
                color={event.positionsLocked ? 'secondary' : 'error'} onClick={() => togglePositionsLocked(event.id)}
                disabled={!!event.archived || event.hidden}>{event.positionsLocked ? 'Unlock' : 'Lock'}</Button>
    );
}
