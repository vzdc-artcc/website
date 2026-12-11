import React from 'react';
import prisma from "@/lib/db";
import UpcomingEventsCarousel from "@/components/HomePage/UpcomingEventsCarousel";
import {getFileUrl} from "@/lib/files";

export default async function HomeUpcomingEvents() {
    const upcomingEvents = await prisma.event.findMany({
        where: {
            start: {
                gt: new Date(),
            },
            hidden: false,
        },
        select: {
            id: true,
            name: true,
            start: true,
            bannerKey: true,
        },
        orderBy: {
            start: 'asc',
        },
        take: 5,
    });

    const imageUrls = Object.fromEntries(upcomingEvents.map((event) => {
        return [event.id, event.bannerKey ? getFileUrl(event.bannerKey) : '/img/logo_large.png'];
    }));

    return <UpcomingEventsCarousel events={upcomingEvents} imageUrls={imageUrls}/>;
}
