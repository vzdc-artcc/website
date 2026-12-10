'use client';

import {deleteEventPosition} from "@/actions/eventPosition";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function EventPositionDeleteButton({position}: { position: { id: string, requestedPosition: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Position"
                             warningMessage="Deleting this position will remove all signups associated with it.  Click again to confirm."
                             successMessage={`Position '${position.requestedPosition}' deleted successfully!`}
                             onDelete={() => deleteEventPosition(position.id, true)}/>
    );
}
