import { ThinkingBlock, TextBlock, ToolUseBlock, ToolResultBlock } from './ContentBlocks'

/**
 * Unified content renderer that routes content types to appropriate block components.
 */

interface MessageContentRendererProps {
    content: any
}

export const MessageContentRenderer = ({ content }: MessageContentRendererProps) => {
    if (!content || typeof content !== 'object') return null

    // Type guard to check if content has a type property
    if (!('type' in content)) return null

    switch (content.type) {
        case 'thinking':
            return <ThinkingBlock content={content.content} />

        case 'text':
            return <TextBlock content={content.content} />

        case 'tool_use':
            return (
                <ToolUseBlock
                    toolName={content.toolName}
                    toolInput={content.toolInput}
                />
            )

        case 'tool_result':
            return <ToolResultBlock content={content.content} />

        default:
            return null
    }
}
