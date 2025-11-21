import { useState, useEffect, useRef } from 'react'
import { ChatMessage } from './ChatMessage'
import { ChatInput } from './ChatInput'
import { FileUploadButton } from './FileUploadButton'
import { FileDownloadModal } from './FileDownloadModal'
import { Download } from 'lucide-react'
import { chatInWorkspaceThread, getWorkspaceThread } from '../api/workspaceService'
import type { ClaudeAgentMessage } from '../types/session'

interface ChatPanelProps {
    workspaceId: string
    threadId: string
    onThreadCreated?: (newThreadId: string) => void
}

export const ChatPanel = ({ workspaceId, threadId, onThreadCreated }: ChatPanelProps) => {
    const [messages, setMessages] = useState<ClaudeAgentMessage[]>([])
    const [isStreaming, setIsStreaming] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [showDownloadModal, setShowDownloadModal] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Load initial messages
    useEffect(() => {
        const loadMessages = async () => {
            if (threadId === 'pending') {
                setMessages([])
                return
            }

            try {
                const data = await getWorkspaceThread(workspaceId, threadId)
                setMessages(data.messages)
            } catch (err: any) {
                setError(err.message || 'Failed to load messages')
            }
        }

        loadMessages()
    }, [workspaceId, threadId])

    // Scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const handleSendMessage = (messageText: string) => {
        if (!messageText.trim() || isStreaming) return

        setIsStreaming(true)
        setError(null)

        // Optimistic user message
        const userMsg: ClaudeAgentMessage = {
            session_id: threadId,
            sequence: messages.length,
            role: 'user',
            content_blocks: [{ type: 'text', content: messageText }],
            created_at: new Date().toISOString(),
        }

        setMessages((prev) => [...prev, userMsg])

        // Placeholder for assistant message
        const assistantMsgId = `temp-${Date.now()}`
        const assistantMsg: ClaudeAgentMessage = {
            _id: assistantMsgId,
            session_id: threadId,
            sequence: messages.length + 1,
            role: 'assistant',
            content_blocks: [],
            created_at: new Date().toISOString(),
        }

        setMessages((prev) => [...prev, assistantMsg])

        chatInWorkspaceThread(
            workspaceId,
            threadId,
            messageText,
            (data) => {
                // Handle SSE events
                if (data.type === 'error') {
                    setError(data.error)
                    return
                }

                if (data.type === 'thread_created') {
                    if (onThreadCreated) {
                        onThreadCreated(data.thread_id)
                    }
                    return
                }

                if (data.type === 'complete') {
                    setIsStreaming(false)
                    return
                }

                // Update assistant message content
                setMessages((prev) => {
                    const newMessages = [...prev]
                    const lastMsgIndex = newMessages.findIndex((m) => m._id === assistantMsgId)

                    if (lastMsgIndex !== -1) {
                        const lastMsg = { ...newMessages[lastMsgIndex] }
                        const contentBlocks = [...lastMsg.content_blocks]

                        if (data.type === 'text' || data.type === 'thinking') {
                            // Append to last block if same type
                            if (
                                contentBlocks.length > 0 &&
                                contentBlocks[contentBlocks.length - 1].type === data.type
                            ) {
                                contentBlocks[contentBlocks.length - 1] = {
                                    ...contentBlocks[contentBlocks.length - 1],
                                    content: contentBlocks[contentBlocks.length - 1].content + data.content,
                                }
                            } else {
                                // New block
                                contentBlocks.push({ type: data.type, content: data.content })
                            }
                        } else if (data.type === 'tool_use' || data.type === 'tool_result') {
                            contentBlocks.push(data)
                        }

                        lastMsg.content_blocks = contentBlocks
                        newMessages[lastMsgIndex] = lastMsg
                    }

                    return newMessages
                })
            },
            (err) => {
                setError(err.message || 'Failed to send message')
                setIsStreaming(false)
            },
            () => {
                setIsStreaming(false)
            }
        )
    }

    return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
                        {threadId === 'pending' ? 'New Conversation' : 'Chat Session'}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {isStreaming ? 'Agent is typing...' : 'Ready'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowDownloadModal(true)}
                        disabled={threadId === 'pending'}
                        className={`p-2 rounded-lg transition-colors ${threadId === 'pending'
                            ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                            : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'
                            }`}
                        title="Download files"
                    >
                        <Download size={18} />
                    </button>
                    <div className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-yellow-400 animate-pulse' : 'bg-green-400'}`} />
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 opacity-60">
                        <div className="text-6xl mb-4">✨</div>
                        <p className="text-lg font-medium">Start a new conversation</p>
                        <p className="text-sm">Type a message to begin</p>
                    </div>
                )}

                {messages.map((msg, idx) => (
                    <ChatMessage key={msg._id || idx} message={msg} />
                ))}

                {error && (
                    <div className="p-4 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-sm text-center">
                        Error: {error}
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
                <ChatInput
                    onSendMessage={handleSendMessage}
                    disabled={isStreaming}
                    placeholder={isStreaming ? 'Agent is thinking...' : 'Type your message...'}
                    leftActions={
                        <FileUploadButton
                            workspaceId={workspaceId}
                            threadId={threadId}
                            disabled={isStreaming}
                            onUploadComplete={(result) => {
                                console.log('File uploaded:', result)
                            }}
                        />
                    }
                />
            </div>

            {/* Download Modal */}
            <FileDownloadModal
                isOpen={showDownloadModal}
                onClose={() => setShowDownloadModal(false)}
                workspaceId={workspaceId}
                threadId={threadId}
            />
        </div>
    )
}
