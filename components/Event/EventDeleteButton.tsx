'use client';

import {deleteEvent} from "@/actions/event";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function EventDeleteButton({event}: { event: { id: string, name: string, } }) {
    return (
        <ConfirmDeleteButton label="Delete Event"
                             warningMessage="Deleting this event will remove all positions and signups associated with it.  Click again to confirm."
                             successMessage={`Event '${event.name}' deleted successfully!`}
                             onDelete={() => deleteEvent(event.id)}/>
    );
}
