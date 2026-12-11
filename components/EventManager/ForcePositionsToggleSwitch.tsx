'use client';
import {toggleManualPositionOpen} from "@/actions/eventPosition";
import {FormControlLabel, Switch} from "@mui/material";

export default function ForcePositionsToggleSwitch({event}: {
    event: { id: string, manualPositionsOpen: boolean, archived: Date | null, },
}) {
    return (
        <FormControlLabel
            control={
                <Switch
                    checked={event.manualPositionsOpen}
                    disabled={!!event.archived}
                    onChange={() => toggleManualPositionOpen(event.id)}
                />
            }
            label="Force Positions Lock Setting? (no auto close)"
        />
    );
}
