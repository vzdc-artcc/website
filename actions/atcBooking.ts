'use server';

import {AtcBooking, MAX_ATC_BOOKINGS} from "@/lib/atcBooking";
import {revalidatePath} from "next/cache";
import prisma from "@/lib/db";
import {User} from "@/types/auth";
import {isTrainingStaff, verifyPermission} from "@/lib/permissions";
import {
    ATC_BOOKING_API_URL,
    atcBookingHeaders,
    fetchAtcBooking,
    fetchAtcBookings,
    getAtcBookingError,
    NO_RESPONSE,
} from "@/lib/atcBookingApi";
import {requestTimeout} from "@/lib/timeout";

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
    const url = isUpdate ? `${ATC_BOOKING_API_URL}/${booking.id}` : ATC_BOOKING_API_URL;

    if (booking.type !== 'training') {
        if (!isUpdate) {
            const bookings = await fetchAtcBookings(String(booking.cid));
            if (Array.isArray(bookings) && bookings.length >= MAX_ATC_BOOKINGS) {
                return `You have reached the maximum number of active bookings (${MAX_ATC_BOOKINGS}). Please delete an existing booking before creating a new one.`;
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
        signal: requestTimeout(),
        method,
        headers: {
            ...atcBookingHeaders,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    }).catch(() => null);

    if (!res) {
        return `Error ${isUpdate ? 'updating' : 'creating'} ATC booking: ${NO_RESPONSE}`;
    }

    if (!res.ok) {
        if (res.status === 404) {
            return createOrUpdateAtcBooking({
                ...booking,
                id: undefined,
            });
        }
        return `Error ${isUpdate ? 'updating' : 'creating'} ATC booking: ${await getAtcBookingError(res)}`;
    }

    revalidatePath('/profile/bookings');
    return res.json();
}

export const deleteAtcBooking = async (id: string): Promise<boolean> => {
    const session = await verifyPermission();

    const booking = await getBooking(Number(id));

    if (!booking || !canModifyBooking(session.user, booking)) {
        return false;
    }

    const res = await fetch(`${ATC_BOOKING_API_URL}/${id}`, {
        signal: requestTimeout(),
        method: 'DELETE',
        headers: atcBookingHeaders,
    }).catch(() => null);

    revalidatePath('/profile/bookings');
    return !!res?.ok;
}