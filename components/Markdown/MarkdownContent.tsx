import React from 'react';
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {Box} from "@mui/material";

export default function MarkdownContent({children}: { children?: string | null, }) {
    return (
        <Box sx={{
            overflowWrap: 'anywhere',
            '& table': {borderCollapse: 'collapse', display: 'block', overflowX: 'auto',},
            '& th, & td': {border: 1, borderColor: 'divider', px: 1.5, py: 0.75,},
            '& img': {maxWidth: '100%', height: 'auto',},
            '& blockquote': {borderLeft: 4, borderColor: 'divider', ml: 0, pl: 2,},
        }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{children || ''}</ReactMarkdown>
        </Box>
    );
}
