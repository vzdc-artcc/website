'use client';
import React from 'react';
import dynamic from "next/dynamic";
import {Skeleton} from "@mui/material";

// MDXEditor cannot render on the server
const RichMarkdownEditor = dynamic(() => import("@/components/Markdown/RichMarkdownEditorClient"), {
    ssr: false,
    loading: () => <Skeleton variant="rounded" height={350}/>,
});

export default RichMarkdownEditor;
