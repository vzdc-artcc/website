'use client';
import React from 'react';
import {deleteAtcBooking} from "@/actions/atcBooking";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function AtcBookingDeleteButton({bookingId}: { bookingId: string }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete Booking"
                             warningMessage="This will permanently delete the ATC booking from VATSIM systems.  Click again to confirm."
                             successMessage="ATC booking deleted successfully!"
                             onDelete={async () => (await deleteAtcBooking(bookingId)) ? {} : {errors: [{message: 'The ATC booking could not be deleted.'}]}}/>
    );
}
