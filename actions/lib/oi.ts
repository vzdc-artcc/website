import 'server-only';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// the controller's own initials when they are free, otherwise a random pair that keeps one of them,
// otherwise any free pair
export const getOperatingInitials = async (firstName: string, lastName: string, otherInitials: string[]): Promise<string> => {
    const taken = new Set(otherInitials);
    const first = firstName.charAt(0).toUpperCase();
    const last = lastName.charAt(0).toUpperCase();

    const preferred = `${first}${last}`;
    if (!taken.has(preferred)) {
        return preferred;
    }

    const keepOne = shuffle([...LETTERS].flatMap((letter) => [`${first}${letter}`, `${letter}${last}`]))
        .find((initials) => !taken.has(initials));
    if (keepOne) {
        return keepOne;
    }

    const anyPair = shuffle([...LETTERS].flatMap((a) => [...LETTERS].map((b) => `${a}${b}`)))
        .find((initials) => !taken.has(initials));

    return anyPair || preferred;
}

const shuffle = <T, >(items: T[]) => {
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}
