'use client';
import React from 'react';
import {
    BlockTypeSelect,
    BoldItalicUnderlineToggles,
    codeBlockPlugin,
    codeMirrorPlugin,
    CreateLink,
    DiffSourceToggleWrapper,
    diffSourcePlugin,
    headingsPlugin,
    imagePlugin,
    InsertCodeBlock,
    InsertImage,
    InsertTable,
    InsertThematicBreak,
    linkDialogPlugin,
    linkPlugin,
    listsPlugin,
    ListsToggle,
    markdownShortcutPlugin,
    MDXEditor,
    MDXEditorMethods,
    quotePlugin,
    Separator,
    StrikeThroughSupSubToggles,
    tablePlugin,
    thematicBreakPlugin,
    toolbarPlugin,
    UndoRedo,
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import {Box, GlobalStyles} from "@mui/material";
import {useColorScheme} from "@mui/material/styles";
import {toast} from "react-toastify";
import {uploadMarkdownImage} from "@/actions/markdownImage";
import {toDiscordMarkdown} from "@/lib/discordMarkdown";
import {getImageError} from "@/lib/files";

export type RichMarkdownEditorProps = {
    value: string,
    onChange: (markdown: string) => void,
    minHeight?: number,
    readOnly?: boolean,
    // only offers what Discord can show, and writes the markdown the way Discord reads it
    discord?: boolean,
};

// The editor only logs a failed upload to the console, so the reason is shown here. It still has to throw, or the
// editor would insert the image.
const uploadImage = async (image: File) => {
    const formData = new FormData();
    formData.set('image', image);

    const imageError = getImageError(image);
    const {url, errors} = imageError ?
        {errors: [{message: imageError}]} :
        await uploadMarkdownImage(formData).catch(() => ({errors: [{message: 'Failed to upload the image.'}]}));

    if (!url) {
        const message = errors?.map((e) => e.message).join('. ') || 'Failed to upload the image.';
        toast.error(message);
        throw new Error(message);
    }

    return url;
}

// Underline and image resizing are left out: they are saved as HTML, which MarkdownContent does not render.
const getPlugins = (initialMarkdown: string, discord: boolean) => [
    headingsPlugin({allowedHeadingLevels: discord ? [1, 2, 3] : [1, 2, 3, 4, 5, 6],}),
    listsPlugin(),
    quotePlugin(),
    linkPlugin(),
    linkDialogPlugin(),
    codeBlockPlugin({defaultCodeBlockLanguage: 'txt',}),
    codeMirrorPlugin({codeBlockLanguages: {txt: 'Plain Text', '': 'Plain Text',},}),
    ...(discord ? [] : [
        thematicBreakPlugin(),
        imagePlugin({disableImageResize: true, imageUploadHandler: uploadImage,}),
        tablePlugin(),
    ]),
    diffSourcePlugin({diffMarkdown: initialMarkdown, viewMode: 'rich-text',}),
    markdownShortcutPlugin(),
    toolbarPlugin({
        toolbarContents: () => (
            <DiffSourceToggleWrapper>
                <UndoRedo/>
                <Separator/>
                <BlockTypeSelect/>
                <BoldItalicUnderlineToggles options={['Bold', 'Italic']}/>
                <StrikeThroughSupSubToggles options={['Strikethrough']}/>
                <Separator/>
                <ListsToggle options={discord ? ['bullet', 'number'] : ['bullet', 'number', 'check']}/>
                <Separator/>
                <CreateLink/>
                {!discord && <InsertImage/>}
                {!discord && <InsertTable/>}
                <InsertCodeBlock/>
                {!discord && <InsertThematicBreak/>}
            </DiffSourceToggleWrapper>
        ),
    }),
];

export default function RichMarkdownEditorClient({
                                                     value,
                                                     onChange,
                                                     minHeight = 300,
                                                     readOnly = false,
                                                     discord = false,
                                                 }: RichMarkdownEditorProps) {

    const {colorScheme} = useColorScheme();
    const editorRef = React.useRef<MDXEditorMethods>(null);
    const lastValue = React.useRef(value);
    const [initialMarkdown] = React.useState(value);
    const [plugins] = React.useState(() => getPlugins(value, discord));

    // MDXEditor only reads its markdown once, so a value set by the form (e.g. cleared after sending) is passed on here
    React.useEffect(() => {
        if (value !== lastValue.current) {
            lastValue.current = value;
            editorRef.current?.setMarkdown(value);
        }
    }, [value]);

    const handleChange = (markdown: string, initialMarkdownNormalize: boolean) => {
        // the first change only normalizes the stored text, so an untouched field is saved as it was
        if (initialMarkdownNormalize) return;

        const newValue = discord ? toDiscordMarkdown(markdown) : markdown;
        lastValue.current = newValue;
        onChange(newValue);
    }

    return (
        <Box sx={{
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            '& .markdown-editor-content': {minHeight, fontFamily: 'var(--font-roboto)',},
        }}>
            {/* the popups are placed in <body>, so these cannot go in the sx above */}
            <GlobalStyles styles={(theme) => ({
                // the editor's dark theme leaves this background white
                '.mdxeditor.dark-theme, .mdxeditor-popup-container.dark-theme': {'--basePageBg': 'var(--baseBase)',},
                // above the MUI dialogs, for editors inside one
                '.mdxeditor-popup-container.mdxeditor-popup-container': {zIndex: theme.zIndex.modal + 1,},
            })}/>
            <MDXEditor
                ref={editorRef}
                className={colorScheme === 'dark' ? 'dark-theme' : 'light-theme'}
                contentEditableClassName="markdown-editor-content"
                markdown={initialMarkdown}
                plugins={plugins}
                readOnly={readOnly}
                // mentions like <@123> are not HTML
                suppressHtmlProcessing={discord}
                onChange={handleChange}
            />
        </Box>
    );
}
