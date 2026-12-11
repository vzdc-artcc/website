'use client';
import React from 'react';
import {deleteAirport} from "@/actions/airports";
import ConfirmDeleteButton from "@/components/Form/ConfirmDeleteButton";

export default function AirportDeleteButton({airport}: { airport: { icao: string, }, }) {
    return (
        <ConfirmDeleteButton variant="icon" label="Delete"
                             warningMessage={`Are you sure you want to delete '${airport.icao}'?  Click again to confirm.`}
                             successMessage={`Airport '${airport.icao}' deleted successfully!`}
                             onDelete={() => deleteAirport(airport.icao)}/>
    );
}
