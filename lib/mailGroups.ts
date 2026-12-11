import 'server-only';

import prisma from "@/lib/db";

export type MailGroup = {
    name: string;
    ids: string[];
}

// the rostered controllers who receive email, and the groups the mail and broadcast forms offer
export const getMailRecipients = async () => {
    const users = await prisma.user.findMany({
        where: {
            controllerStatus: {
                not: "NONE",
            },
            receiveEmail: true,
        },
        select: {
            id: true,
            cid: true,
            firstName: true,
            lastName: true,
            rating: true,
            controllerStatus: true,
            roles: true,
        },
        orderBy: {
            lastName: 'asc',
        },
    });

    const home = users.filter((user) => user.controllerStatus === "HOME");
    const getIds = (list: typeof users) => list.map((user) => user.id);

    const groups: MailGroup[] = [
        {
            name: 'All Rostered Controllers',
            ids: getIds(users),
        },
        {
            name: 'Home Observers',
            ids: getIds(home.filter((user) => user.rating === 1)),
        },
        {
            name: 'Home S1',
            ids: getIds(home.filter((user) => user.rating === 2)),
        },
        {
            name: 'Home S2',
            ids: getIds(home.filter((user) => user.rating === 3)),
        },
        {
            name: 'Home S3',
            ids: getIds(home.filter((user) => user.rating === 4)),
        },
        {
            name: 'Home C1/C3',
            ids: getIds(home.filter((user) => [5, 6, 7].includes(user.rating))),
        },
        {
            name: 'Instructors',
            ids: getIds(users.filter((user) => user.roles.includes("INSTRUCTOR"))),
        },
        {
            name: 'Mentors',
            ids: getIds(users.filter((user) => user.roles.includes("MENTOR"))),
        },
        {
            name: 'Visiting Controllers',
            ids: getIds(users.filter((user) => user.controllerStatus === "VISITOR")),
        },
        {
            name: 'All Training Staff',
            ids: getIds(users.filter((user) => user.roles.some((r) => ["MENTOR", "INSTRUCTOR"].includes(r)))),
        },
    ];

    return {
        users: users.map(({id, cid, firstName, lastName}) => ({id, cid, firstName, lastName})),
        groups,
    };
}
