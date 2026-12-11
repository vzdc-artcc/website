import 'server-only';

import {AtcBooking} from "@/lib/atcBooking";

const {ATC_BOOKING_TOKEN: token} = process.env;

export const ATC_BOOKING_API_URL = 'https://atc-bookings.vatsim.net/api/booking';

export const atcBookingHeaders = {
    Authorization: `Bearer ${token}`,
};

// the error message of a failed request, which is not always json
export const getAtcBookingError = async (res: Response) => {
    const json = await res.json().catch(() => ({}));
    return json.message || res.statusText;
}

// only the bookings made with this facility's key
export const fetchAtcBookings = async (onlyCid?: string): Promise<AtcBooking[] | string> => {
    const queryParams = new URLSearchParams();
    queryParams.append('key_only', '1');
    queryParams.append('sort', 'start');

    if (onlyCid) {
        queryParams.append('cid', onlyCid);
    }

    const res = await fetch(`${ATC_BOOKING_API_URL}?${queryParams.toString()}`, {
        headers: atcBookingHeaders,
        cache: 'no-store',
    });

    if (!res.ok) {
        return `Error fetching ATC bookings: ${await getAtcBookingError(res)}`;
    }

    return res.json();
}

export const fetchAtcBooking = async (id: number): Promise<AtcBooking | string> => {
    const res = await fetch(`${ATC_BOOKING_API_URL}/${id}`, {
        headers: atcBookingHeaders,
        cache: 'no-store',
    });

    if (!res.ok) {
        return `Error fetching ATC booking: ${await getAtcBookingError(res)}`;
    }

    return res.json();
}
