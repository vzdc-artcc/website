'use client';
import {ClipboardEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode, useEffect, useState} from "react";
import {Box, Button, Stack, Typography} from "@mui/material";
import Watermark from "@/components/Watermark/Watermark";
import {formatZuluDate} from "@/lib/date";

const preventCopy = (e: ClipboardEvent) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
    }
};

// The DataGrid copies the focused cell on Ctrl/Cmd + C without a text selection, so it must not get the event
const stopCopyShortcut = (e: ReactKeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.stopPropagation();
    }
};

// Browsers do not report screenshots. This hides the content and makes the watermark stronger on the signs of one that
// a page can see: the PrintScreen key, Win/Cmd + Shift (the start of the Windows and macOS shortcuts) and the window
// losing focus, which also happens when a snipping tool opens. The content is always left out when printing.
// Its text cannot be selected, copied or dragged either, except in inputs.
export default function ScreenshotWatermark({text, initialTime, children,}: {
    text: string,
    initialTime: Date,
    children: ReactNode,
}) {
    const [hidden, setHidden] = useState(false);
    // starts with the time of the server, so that the first render is the same on both sides
    const [time, setTime] = useState(initialTime);

    // keeps the time on the watermark current while the page stays open
    useEffect(() => {
        const interval = setInterval(() => setTime(new Date()), 10 * 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const hide = () => setHidden(true);

        // Only a click shows the content again. A timer could end while the user is still selecting the area to capture.
        const show = () => {
            if (document.hasFocus()) {
                setHidden(false);
            }
        };

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'PrintScreen' || (e.metaKey && e.shiftKey)) {
                hide();
            }
        };

        if (!document.hasFocus()) {
            hide();
        }

        window.addEventListener('keydown', onKey, true);
        // Windows only sends the keyup of PrintScreen
        window.addEventListener('keyup', onKey, true);
        window.addEventListener('blur', hide);
        window.addEventListener('click', show);

        return () => {
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('keyup', onKey, true);
            window.removeEventListener('blur', hide);
            window.removeEventListener('click', show);
        };
    }, []);

    return (
        // almost flat and without a gap, so that even a single table row has the text on it
        <Watermark text={`${text} ${formatZuluDate(time)}`} gap={0} rotate={-8} opacity={hidden ? 0.5 : 0.15}>
            {/* Kept mounted, so that filters and typed text are not lost. No pointer events, so that the click to show it cannot press a hidden button. */}
            <Box inert={hidden} onCopy={preventCopy} onCut={preventCopy} onKeyDownCapture={stopCopyShortcut}
                 onDragStart={(e) => e.preventDefault()} sx={{
                minHeight: 200,
                opacity: hidden ? 0 : 1,
                pointerEvents: hidden ? 'none' : 'auto',
                userSelect: 'none',
                '& input, & textarea': {userSelect: 'text',},
                '@media print': {opacity: 0,},
            }}>
                {children}
            </Box>
            {hidden && <Stack spacing={1} sx={{position: 'absolute', top: 0, left: 0, right: 0, pt: 8, alignItems: 'center',}}>
                <Typography>This page is hidden to protect private information.</Typography>
                <Button variant="contained">Show page</Button>
            </Stack>}
        </Watermark>
    );
}
