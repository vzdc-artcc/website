'use client';
import {deleteEventPreset} from "@/actions/eventPreset";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export function EventPositionPresetDeleteButton({positionPreset}: { positionPreset: { id: string, name: string, } }) {
    return (
        <ConfirmDeleteButton label="Delete Event Position Preset"
                             warningMessage="Deleting this preset is not reversable.  Click again to confirm."
                             successMessage={`Position preset '${positionPreset.name}' deleted successfully!`}
                             onDelete={() => deleteEventPreset(positionPreset.id)}/>
    );
}
