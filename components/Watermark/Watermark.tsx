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
    // Rough text width, so that rotated text fits in its tile
    const size = Math.ceil(text.length * fontSize * 0.65 + gap);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rotate} ${size / 2} ${size / 2})" font-family="Arial, sans-serif" font-size="${fontSize}" fill="#808080" fill-opacity="${opacity}">${escapeXml(text)}</text></svg>`;

    return (
        <Box sx={{position: 'relative',}}>
            {children}
            <Box aria-hidden sx={{position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',}}
                 style={{backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,}}/>
        </Box>
    );
}
