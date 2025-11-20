import type { ClaudeAgentMessage } from '../types/session'
import { MessageContentRenderer } from './common/MessageContentRenderer'

interface ChatMessageProps {
    message: ClaudeAgentMessage
}

export const ChatMessage = ({ message }: ChatMessageProps) => {
    const isUser = message.role === 'user'

    if (isUser) {
        // Simple user message rendering
        const textContent = message.content_blocks.find((c: any) => c.type === 'text')
        return (
            <div className="flex justify-end mb-4">
                <div className="max-w-[80%]">
                    <div className="rounded-2xl rounded-tr-sm px-4 py-3 bg-purple-600 text-white shadow-md">
                        <div className="text-sm font-semibold mb-1 opacity-90">You</div>
                        <div className="text-base whitespace-pre-wrap break-words">
                            {textContent?.content || ''}
                        </div>
                        <div className="text-xs mt-1 opacity-70 text-right">
                            {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Assistant message with multiple content types
    return (
        <div className="flex justify-start mb-4">
            <div className="max-w-[90%]">
                <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-md">
                    <div className="text-sm font-semibold mb-2 text-purple-600 dark:text-yellow-500">Assistant</div>

                    {/* Render each content block */}
                    {message.content_blocks.map((content: any, index: number) => (
                        <MessageContentRenderer key={index} content={content} />
                    ))}

                    <div className="text-xs mt-2 text-gray-400 dark:text-gray-500">
                        {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                </div>
            </div>
        </div>
    )
}
