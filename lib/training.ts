// shared by client components and server code, so nothing here can touch the database.

export const TRAINING_ENVIRONMENTS = process.env.TRAINING_ENVIRONMENTS?.split(",") || ["ERR-CONFIG"];
export const BUFFER_TIME = Number(process.env.BUFFER_TIME) || 15; // in minutes

export const getLessonsDuration = (lessons: { duration: number, }[]) => {
    return lessons.reduce((total, lesson) => total + lesson.duration, 0);
}

export const getAppointmentEnd = (start: Date, lessons: { duration: number, }[]) => {
    return new Date(start.getTime() + getLessonsDuration(lessons) * 60 * 1000);
}

export const getSessionHours = (sessions: { start: Date, end: Date, }[]) => {
    return sessions.reduce((total, session) => total + (session.end.getTime() - session.start.getTime()) / (1000 * 60 * 60), 0);
}

export const getDisplayName = (user: { preferredName?: string | null, firstName: string | null, lastName: string | null, }) => {
    return user.preferredName || `${user.firstName} ${user.lastName}`;
}

export const getLastSessionColor = (date: Date): 'success' | 'warning' | 'error' => {
    const oneWeekInMs = 7 * 24 * 60 * 60 * 1000;
    const timeSince = Date.now() - new Date(date).getTime();

    if (timeSince > 2 * oneWeekInMs) {
        return 'error';
    } else if (timeSince > oneWeekInMs) {
        return 'warning';
    }
    return 'success';
}
