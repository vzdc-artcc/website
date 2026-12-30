import {ReactNode} from "react";
import {Box} from "@mui/material";

const escapeXml = (text: string) => text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Has no hooks or browser APIs, so it works in server and client components.
export default function Watermark({text, children, fontSize = 18, gap = 80, rotate = -25, opacity = 0.15,}: {
    text: string,
    children: ReactNode,
    fontSize?: number,
    gap?: number,
    rotate?: number,
    opacity?: number,
}) {
    // The box around the rotated text (its width is a rough guess). With no gap, the lines of text almost touch.
    const textWidth = text.length * fontSize * 0.6;
    const angle = Math.abs(rotate) * Math.PI / 180;
    const width = Math.ceil(textWidth * Math.cos(angle) + fontSize * Math.sin(angle) + gap);
    const height = Math.ceil(textWidth * Math.sin(angle) + fontSize * Math.cos(angle) + gap);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rotate} ${width / 2} ${height / 2})" font-family="Arial, sans-serif" font-size="${fontSize}" fill="#808080">${escapeXml(text)}</text></svg>`;

    return (
        <Box sx={{position: 'relative',}}>
            {children}
            {/* The opacity is not part of the image, so changing it shows at once. Browsers leave out backgrounds when printing unless told otherwise. */}
            <Box aria-hidden sx={{
                position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', opacity,
                '@media print': {opacity: 0.5, printColorAdjust: 'exact',},
            }}
                 style={{backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,}}/>
        </Box>
    );
}
