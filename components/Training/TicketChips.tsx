import React from 'react';
import {Chip} from "@mui/material";

// one chip per lesson of a session, green when the lesson was passed
export default function TicketChips({tickets}: {
    tickets: { id: string, passed: boolean, lesson: { identifier: string, }, }[],
}) {
    return tickets.map((ticket) => (
        <Chip
            key={ticket.id}
            label={ticket.lesson.identifier}
            size="small"
            color={ticket.passed ? 'success' : 'error'}
            style={{margin: '2px'}}
        />
    ));
}
