'use client';
import React from 'react';
import {LinearProgress, ListItemButton} from "@mui/material";
import Link, {useLinkStatus} from "next/link";
import {usePathname} from "next/navigation";

// useLinkStatus only works inside the Link. the delay keeps the bar from flashing on fast navigations.
function LinkPendingBar() {
    const {pending} = useLinkStatus();

    if (!pending) {
        return null;
    }

    return (
        <LinearProgress sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 2,
            opacity: 0,
            animation: 'fadeIn 0s 100ms forwards',
            '@keyframes fadeIn': {to: {opacity: 1,},},
        }}/>
    );
}

export default function AdminListItemButton({href, children,}: { href: string, children: React.ReactNode }) {

    const pathname = usePathname();

    return (
        <Link href={href} style={{textDecoration: 'none', color: 'inherit',}}>
            <ListItemButton selected={pathname.startsWith(href)}>
                {children}
                <LinkPendingBar/>
            </ListItemButton>
        </Link>
    );
}
