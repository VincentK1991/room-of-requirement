import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getWorkspace, listWorkspaceThreads, deleteWorkspaceThread } from '../api/workspaceService'
import type { Workspace, WorkspaceThread } from '../types/workspace'
import { ChatPanel } from './ChatPanel'
import { ArrowLeft, MessageSquare, Trash2, Plus, Loader2 } from 'lucide-react'

export const WorkspacePage = () => {
    const { workspaceId, threadId } = useParams<{ workspaceId: string; threadId?: string }>()
    const navigate = useNavigate()

    const [workspace, setWorkspace] = useState<Workspace | null>(null)
    const [threads, setThreads] = useState<WorkspaceThread[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const loadData = async () => {
            if (!workspaceId) return

            try {
                setLoading(true)
                const wsData = await getWorkspace(workspaceId)
                setWorkspace(wsData)

                const threadsData = await listWorkspaceThreads(workspaceId)
                setThreads(threadsData)
                setError(null)
            } catch (err: any) {
                setError(err.message || 'Failed to load workspace')
            } finally {
                setLoading(false)
            }
        }

        loadData()
    }, [workspaceId])

    const handleThreadCreated = (newThreadId: string) => {
        // Refresh threads list and navigate to new thread
        if (workspaceId) {
            listWorkspaceThreads(workspaceId).then(setThreads)
            navigate(`/workspace/${workspaceId}/${newThreadId}`)
        }
    }

    const handleDeleteThread = async (e: React.MouseEvent, tId: string) => {
        e.preventDefault()
        e.stopPropagation()

        if (!workspaceId || !confirm('Are you sure you want to delete this thread?')) return

        try {
            await deleteWorkspaceThread(workspaceId, tId)
            setThreads(prev => prev.filter(t => t.claude_session_id !== tId))

            if (threadId === tId) {
                navigate(`/workspace/${workspaceId}`)
            }
        } catch (err: any) {
            alert('Failed to delete thread: ' + err.message)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <Loader2 className="animate-spin text-purple-600 dark:text-yellow-500" size={48} />
            </div>
        )
    }

    if (error || !workspace) {
        return (
            <div className="min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
                <div className="max-w-2xl mx-auto text-center">
                    <div className="text-red-600 mb-4 text-xl">Error: {error || 'Workspace not found'}</div>
                    <Link to="/" className="text-purple-600 hover:underline">Return Home</Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between shadow-sm z-10">
                <div className="flex items-center gap-4">
                    <Link to="/" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                        <ArrowLeft size={20} className="text-gray-600 dark:text-gray-300" />
                    </Link>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">{workspace.name}</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 max-w-md">
                            {workspace.description}
                        </p>
                    </div>
                </div>
            </header>

            <div className="flex-1 flex overflow-hidden">
                {/* Sidebar - Thread List */}
                <aside className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                        <Link
                            to={`/workspace/${workspaceId}/pending`}
                            className="flex items-center justify-center gap-2 w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-all shadow-md hover:shadow-lg"
                        >
                            <Plus size={18} />
                            New Chat
                        </Link>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {threads.length === 0 && (
                            <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                                No threads yet
                            </div>
                        )}

                        {threads.map(thread => (
                            <Link
                                key={thread.claude_session_id}
                                to={`/workspace/${workspaceId}/${thread.claude_session_id}`}
                                className={`block p-3 rounded-xl transition-all group relative ${threadId === thread.claude_session_id
                                        ? 'bg-purple-50 dark:bg-gray-700 border-purple-200 dark:border-gray-600 border shadow-sm'
                                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 border border-transparent'
                                    }`}
                            >
                                <div className="flex items-start gap-3">
                                    <MessageSquare size={18} className={`mt-1 flex-shrink-0 ${threadId === thread.claude_session_id ? 'text-purple-600 dark:text-yellow-500' : 'text-gray-400'
                                        }`} />
                                    <div className="flex-1 min-w-0">
                                        <h4 className={`text-sm font-medium truncate ${threadId === thread.claude_session_id ? 'text-purple-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'
                                            }`}>
                                            {thread.metadata?.title || 'Untitled Chat'}
                                        </h4>
                                        <div className="flex items-center justify-between mt-1">
                                            <span className="text-xs text-gray-500 dark:text-gray-500">
                                                {new Date(thread.updated_at).toLocaleDateString()}
                                            </span>
                                            <span className="text-xs bg-gray-100 dark:bg-gray-600 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-300">
                                                {thread.message_count}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={(e) => handleDeleteThread(e, thread.claude_session_id)}
                                    className="absolute right-2 top-2 p-1.5 rounded-lg bg-white dark:bg-gray-800 text-red-500 opacity-0 group-hover:opacity-100 shadow-sm hover:bg-red-50 dark:hover:bg-red-900/30 transition-all"
                                    title="Delete thread"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </Link>
                        ))}
                    </div>
                </aside>

                {/* Main Content - Chat Panel */}
                <main className="flex-1 bg-gray-50 dark:bg-gray-900 p-4 overflow-hidden">
                    {threadId ? (
                        <ChatPanel
                            key={threadId} // Force remount on thread change
                            workspaceId={workspaceId!}
                            threadId={threadId}
                            onThreadCreated={handleThreadCreated}
                        />
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500">
                            <div className="w-24 h-24 bg-gray-200 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                                <MessageSquare size={40} />
                            </div>
                            <h2 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">
                                Select a conversation
                            </h2>
                            <p className="max-w-sm text-center">
                                Choose a thread from the sidebar or start a new chat to begin working in this workspace.
                            </p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    )
}
