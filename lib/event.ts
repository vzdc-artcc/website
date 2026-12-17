import {z} from "zod";
import {EventType} from "@/generated/prisma/browser";
import type {ZodErrorSlimResponse} from "@/types";

// shared by the event form, which checks each step as it is filled in, and upsertEvent

const MAX_FILE_SIZE = 1024 * 1024 * 4;
const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/gif'];

const isAfterToday = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date > today;
};

const bannerImageOrUrlExists = (data: { id?: string, bannerImage?: unknown, bannerUrl?: string, }) => {
    if (data.id) {
        return true; // Skip validation if editing
    }

    const file = data.bannerImage as File | undefined;
    if (file && file.size > 0) {
        return ALLOWED_FILE_TYPES.includes(file.type || '') && file.size <= MAX_FILE_SIZE;
    }

    return !!data.bannerUrl && z.url().safeParse(data.bannerUrl).success;
};

const isLongerThan30Minutes = (start: Date, end: Date) => (end.getTime() - start.getTime()) / (1000 * 60) > 30;

export const eventZ = z.object({
    id: z.string().optional(),
    name: z.string().min(3, {
        error: "Name must be between 3 and 255 characters"
    }).max(255, {
        error: "Name must be between 3 and 255 characters"
    }),
    host: z.string().min(1, {
        error: "Host is required"
    }).max(100, {
        error: "Host must be less than 100 characters"
    }),
    start: z.date({
        error: (issue) => issue.input === undefined ? 'Start date is required' : undefined
    }).refine(isAfterToday, {
        error: "Start date must be after today"
    }),
    end: z.date({
        error: (issue) => issue.input === undefined ? 'End date is required' : undefined
    }),
    enableBufferTimes: z.boolean().optional(),
    type: z.enum(EventType, {
        error: (issue) => issue.input === undefined ? 'Type is required' : undefined
    }),
    description: z.string().min(10, {
        error: "Description must be at least 10 characters."
    }),
    bannerImage: z.any().optional(),
    bannerUrl: z.string().optional(),
    featuredFields: z.array(z.string()),
}).refine(data => isLongerThan30Minutes(data.start, data.end), {
    path: ["end"],
    error: "Event duration must be longer than 30 minutes."
}).refine(data => data.start <= data.end, {
    path: ["start"],
    error: "Start date must be before the end date."
}).refine(bannerImageOrUrlExists, {
    path: ["bannerImage", "bannerUrl"],
    error: "Either banner image or a VALID banner URL must exist."
});

export const validateEventInput = (input: { [key: string]: unknown }): ZodErrorSlimResponse => {
    const data = eventZ.safeParse(input);

    return {
        success: data.success,
        errors: data.error ? data.error.issues.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
        })) : [],
    };
}

// event times are whole minutes. the date pickers keep the seconds of the time the form was opened, so an event shown
// as starting at 2320z could otherwise start at 23:20:53, and its splits with it
export const toMinute = (date: Date) => new Date(Math.floor(date.getTime() / 60_000) * 60_000);

// positions of a buffered event can start 2 hours before it and end 2 hours after it
export const getPositionTimeBounds = (event: { start: Date, end: Date, enableBufferTimes: boolean, }) => {
    const buffer = event.enableBufferTimes ? 1000 * 60 * 60 * 2 : 0;
    return {
        minStart: new Date(event.start.getTime() - buffer),
        maxEnd: new Date(event.end.getTime() + buffer),
    };
}
