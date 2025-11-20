import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

/**
 * Shared content block components for rendering thinking, text, tool use, and tool results.
 */

interface ThinkingBlockProps {
    content: string
}

export const ThinkingBlock = ({ content }: ThinkingBlockProps) => {
    if (!content) return null

    return (
        <div className="my-2 pl-3 border-l-2 border-purple-300 dark:border-yellow-500">
            <div className="text-sm text-gray-500 dark:text-gray-400 italic">
                💭 Thinking...
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300 italic mt-1 whitespace-pre-wrap">
                {content}
            </div>
        </div>
    )
}

interface TextBlockProps {
    content: string
}

export const TextBlock = ({ content }: TextBlockProps) => {
    if (!content) return null

    return (
        <div className="my-2 text-base text-gray-800 dark:text-gray-200 prose prose-base dark:prose-invert max-w-none">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    code({ inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || '')
                        return !inline && match ? (
                            <SyntaxHighlighter
                                style={vscDarkPlus}
                                language={match[1]}
                                PreTag="div"
                                {...props}
                            >
                                {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                        ) : (
                            <code className="bg-purple-100 dark:bg-gray-700 text-purple-600 dark:text-yellow-400 px-1 py-0.5 rounded text-xs" {...props}>
                                {children}
                            </code>
                        )
                    },
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    )
}

interface ToolUseBlockProps {
    toolName: string
    toolInput: any
}

export const ToolUseBlock = ({ toolName, toolInput }: ToolUseBlockProps) => {
    const [isExpanded, setIsExpanded] = useState(false)

    return (
        <div className="my-2">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-2 px-3 py-2 bg-purple-50 hover:bg-purple-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-purple-600 dark:text-yellow-400 rounded-lg text-sm font-medium transition-all border border-purple-200 dark:border-yellow-500/30 shadow-sm"
            >
                <span>🔧</span>
                <span>{toolName}</span>
                <span className="ml-1">{isExpanded ? '▼' : '▶'}</span>
            </button>
            {isExpanded && (
                <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-inner">
                    <div className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Input:</div>
                    <pre className="text-sm text-gray-700 dark:text-gray-200 overflow-x-auto whitespace-pre-wrap break-words">
                        {JSON.stringify(toolInput, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    )
}

interface ToolResultBlockProps {
    content: string
}

export const ToolResultBlock = ({ content }: ToolResultBlockProps) => {
    const [isExpanded, setIsExpanded] = useState(false)

    return (
        <div className="my-2">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center gap-2 px-3 py-2 bg-green-50 hover:bg-green-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-green-600 dark:text-green-400 rounded-lg text-sm font-medium transition-all border border-green-200 dark:border-green-500/30 shadow-sm"
            >
                <span>📊</span>
                <span>Tool Result</span>
                <span className="ml-1">{isExpanded ? '▼' : '▶'}</span>
            </button>
            {isExpanded && (
                <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-inner">
                    <pre className="text-sm text-gray-700 dark:text-gray-200 overflow-x-auto whitespace-pre-wrap break-words">
                        {content}
                    </pre>
                </div>
            )}
        </div>
    )
}
