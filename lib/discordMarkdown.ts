// The editor writes standard markdown, which escapes some characters that Discord needs or shows as they are.
export const toDiscordMarkdown = (markdown: string) => markdown
    // mentions, channels, custom emojis and timestamps: \<@123>, \<#123>, \<:name:123>, \<t:123:R>
    .replace(/\\<(?=(?:@[!&]?\d+|#\d+|a?:\w+:\d+|t:\d+(?::\w)?)>)/g, '<')
    // links without their own text: Discord does not link [url](url)
    .replace(/\[(https?:\/\/[^\]\s]+)]\(\1\)/g, '$1')
    // spaces at the edge of a line
    .replace(/&#x20;/g, ' ')
    // line breaks
    .replace(/\\\n/g, '\n');
