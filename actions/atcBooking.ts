'use server';

import {AtcBooking} from "@/lib/atcBooking";
import {revalidatePath} from "next/cache";
import prisma from "@/lib/db";
import {User} from "next-auth";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";

const {ATC_BOOKING_TOKEN: token} = process.env;

// training bookings are made by the training staff for training appointments, every other booking must be your own
const canModifyBooking = (user: User, booking: { cid: number, type?: string, }) => {
    return booking.type === 'training' ? isTrainingStaff(user) : Number(user.cid) === Number(booking.cid);
}

const getBooking = async (id: number) => {
    const booking = await fetchAtcBooking(id) as AtcBooking | AtcBooking[] | string;

    if (typeof booking === 'string') {
        return null;
    }

    return Array.isArray(booking) ? booking[0] || null : booking;
}

export const fetchTrainingBooking = async (id: string): Promise<AtcBooking | null> => {
    const res = await fetch(`https://atc-bookings.vatsim.net/api/booking/${id}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        next: {
            revalidate: 0,
        },
    });

    const json = await res.json();

    if (!res.ok) {
        return null;
    }

    if (Array.isArray(json) && json.length > 0) {
        return json[0] || null;
    }

    return null;
}

export const fetchAtcBookings = async (onlyCid?: string): Promise<AtcBooking[] | string> => {
    const queryParams = new URLSearchParams();
    queryParams.append('key_only', '1');
    queryParams.append('sort', 'start');

    if (onlyCid) {
        queryParams.append('cid', onlyCid);
    }

    const res = await fetch(`https://atc-bookings.vatsim.net/api/booking?${queryParams.toString()}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        next: {
            revalidate: 0,
        },
    });

    const json = await res.json();

    if (!res.ok) {
        return `Error fetching ATC bookings: ${json.message || res.statusText}`;
    }


    return json;
}

export const fetchAtcBooking = async (id: number): Promise<AtcBooking | string> => {
    const res = await fetch(`https://atc-bookings.vatsim.net/api/booking/${id}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        next: {
            revalidate: 0,
        },
    });

    const json = await res.json();

    if (!res.ok) {
        return `Error fetching ATC booking: ${json.message || res.statusText}`;
    }

    return json;
}

export const createOrUpdateAtcBooking = async (
    booking: Omit<AtcBooking, 'id'> & { id?: number },
): Promise<AtcBooking | string> => {
    const session = await verifyPermission((user) => canModifyBooking(user, booking));

    const isUpdate = typeof booking.id === 'number';

    if (isUpdate) {
        const oldBooking = await getBooking(booking.id as number);

        if (oldBooking && !canModifyBooking(session.user, oldBooking)) {
            return 'You do not have permission to edit this booking.';
        }
    }
    const url = isUpdate
        ? `https://atc-bookings.vatsim.net/api/booking/${booking.id}`
        : `https://atc-bookings.vatsim.net/api/booking`;

    if (booking.type !== 'training') {
        if (!isUpdate) {
            const bookings = await fetchAtcBookings(String(booking.cid));
            if (Array.isArray(bookings) && bookings.length >= 2) {
                return 'You have reached the maximum number of active bookings (2). Please delete an existing booking before creating a new one.';
            }
        }

        // validate to make sure that the start of the booking is made at most 72 hours in advance and the booking can be at most 2 hours long
        const start = new Date(booking.start);
        const end = new Date(booking.end);
        const now = new Date();

        if (start.getTime() - now.getTime() < 2 * 60 * 60 * 1000) {
            return 'Bookings must be made at least 2 hours in advance.';
        }

        if (start.getTime() - now.getTime() > 72 * 60 * 60 * 1000) {
            return 'Bookings can only be made up to 72 hours in advance.';
        }

        if (end.getTime() - start.getTime() > 2 * 60 * 60 * 1000) {
            return 'Bookings can only be made for a maximum duration of 2 hours.';
        }
    }

    const prefixes = await prisma.statisticsPrefixes.findFirst();
    if (prefixes && !prefixes.prefixes.some(prefix => booking.callsign.startsWith(prefix)) && booking.type) {
        return `Error: Callsign is not valid for this ARTCC.`;
    }

    const method = isUpdate ? 'PUT' : 'POST';
    const {id, ...body} = booking;

    const res = await fetch(url, {
        method,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
    });

    const json = await res.json();

    if (!res.ok) {
        if (res.status === 404) {
            return createOrUpdateAtcBooking({
                ...booking,
                id: undefined,
            });
        }
        console.log(json);
        return `Error ${isUpdate ? 'updating' : 'creating'} ATC booking: ${json.message || res.statusText}`;
    }

    revalidatePath('/profile/bookings');
    return json;
}

export const deleteAtcBooking = async (id: string): Promise<boolean> => {
    const session = await verifyPermission();

    const booking = await getBooking(Number(id));

    if (!booking || !canModifyBooking(session.user, booking)) {
        return false;
    }

    const res = await fetch(`https://atc-bookings.vatsim.net/api/booking/${id}`, {
        method: 'DELETE',
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    revalidatePath('/profile/bookings');
    return res.ok;
}