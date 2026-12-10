export type AtcBooking = {
    id: number;
    callsign: string;
    cid: number;
    type?: 'booking' | 'event' | 'exam' | 'training';
    division?: string;
    subdivision?: string;
    start: string; // ISO 8601 date string
    end: string;   // ISO 8601 date string
};

// the most active bookings a controller can hold
export const MAX_ATC_BOOKINGS = 2;
