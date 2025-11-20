import { useState, type FormEvent, type ReactNode } from 'react'
import { Send } from 'lucide-react'

interface ChatInputProps {
    onSendMessage: (message: string) => void
    placeholder?: string
    disabled?: boolean
    leftActions?: ReactNode
}

export const ChatInput = ({
    onSendMessage,
    placeholder = 'Type your message...',
    disabled = false,
    leftActions,
}: ChatInputProps) => {
    const [input, setInput] = useState('')

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault()

        const trimmedInput = input.trim()
        if (!trimmedInput || disabled) return

        onSendMessage(trimmedInput)
        setInput('')
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        // Send on Enter, new line on Shift+Enter
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSubmit(e)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="p-4">
            <div className="flex gap-3 items-end">
                {/* Left Actions (e.g., file upload button) */}
                {leftActions && <div className="flex-shrink-0">{leftActions}</div>}

                {/* Text Input */}
                <div className="flex-1 relative">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        disabled={disabled}
                        rows={1}
                        className="w-full resize-none rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-yellow-500 focus:border-transparent text-base transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{
                            minHeight: '48px',
                            maxHeight: '150px',
                            height: 'auto',
                        }}
                    />
                </div>

                {/* Send Button */}
                <button
                    type="submit"
                    disabled={!input.trim() || disabled}
                    className={`p-3 rounded-xl font-medium transition-all duration-200 ${input.trim() && !disabled
                            ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transform hover:scale-105'
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                        }`}
                >
                    <Send size={20} />
                </button>
            </div>

            {/* Helper Text */}
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
                Press <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded shadow-sm">Enter</kbd> to send,
                <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded ml-1 shadow-sm">Shift+Enter</kbd> for new line
            </div>
        </form>
    )
}
