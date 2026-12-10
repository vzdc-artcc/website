import React, {Suspense} from 'react';
import {Badge} from "@mui/material";

async function MenuBadgeCount({count, children}: { count: Promise<number>, children: React.ReactNode, }) {
    return (
        <Badge color="primary" badgeContent={await count}>
            {children}
        </Badge>
    );
}

// the badge overlays the icon, so the icon alone is shown until the count arrives
export default function MenuBadge({count, children}: { count: Promise<number>, children: React.ReactNode, }) {
    return (
        <Suspense fallback={children}>
            <MenuBadgeCount count={count}>{children}</MenuBadgeCount>
        </Suspense>
    );
}
