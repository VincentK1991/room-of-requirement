import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getWorkspace, listWorkspaceThreads, deleteWorkspaceThread } from '../api/workspaceService'
import type { Workspace, WorkspaceThread } from '../types/workspace'
import { ChatPanel } from './ChatPanel'
import { FileExplorer } from './FileExplorer'
import { FileEditor } from './FileEditor'
import { ArrowLeft, MessageSquare, Trash2, Plus, Loader2, FileText, Layers, ChevronLeft, ChevronRight } from 'lucide-react'

export const WorkspacePage = () => {
    const { workspaceId, threadId } = useParams<{ workspaceId: string; threadId?: string }>()
    const navigate = useNavigate()

    const [workspace, setWorkspace] = useState<Workspace | null>(null)
    const [threads, setThreads] = useState<WorkspaceThread[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'chats' | 'files'>('chats')
    const [selectedFile, setSelectedFile] = useState<string | null>(null)
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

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
            } catch (err) {
                setError((err as Error).message || 'Failed to load workspace')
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

    const handleFileSelect = (path: string) => {
        setSelectedFile(path)
        // Clear thread selection when opening a file
        if (threadId) {
            navigate(`/workspace/${workspaceId}`)
        }
    }

    const handleFileSave = () => {
        // Refresh file explorer if needed, or just notify success
    }

    const handleCloseFile = () => {
        setSelectedFile(null)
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
        } catch (err) {
            alert('Failed to delete thread: ' + (err as Error).message)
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
        <div className="h-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between shadow-sm z-10 flex-shrink-0">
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
                <button
                    onClick={() => setActiveTab('files')}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors text-sm font-medium"
                >
                    <Layers size={16} />
                    Manage Skills
                </button>

            </header>

            <div className="flex-1 flex min-h-0">
                {/* Sidebar - Thread List */}
                <aside className={`bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-all duration-300 flex-shrink-0 relative ${sidebarCollapsed ? 'w-0' : 'w-80'
                    }`}>
                    {/* Collapse Toggle Button */}
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="absolute -right-3 top-4 z-20 p-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full shadow-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                    </button>

                    <div className={`flex flex-col h-full ${sidebarCollapsed ? 'hidden' : ''}`}>
                        {/* Sidebar Tabs */}
                        <div className="flex border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                            <button
                                onClick={() => setActiveTab('chats')}
                                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeTab === 'chats'
                                    ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50/50 dark:bg-gray-700/50'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                                    }`}
                            >
                                <MessageSquare size={16} />
                                Chats
                            </button>
                            <button
                                onClick={() => setActiveTab('files')}
                                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeTab === 'files'
                                    ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50/50 dark:bg-gray-700/50'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                                    }`}
                            >
                                <FileText size={16} />
                                Files
                            </button>
                        </div>

                        {activeTab === 'chats' ? (
                            <>
                                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                                    <Link
                                        to={`/workspace/${workspaceId}/pending`}
                                        className="flex items-center justify-center gap-2 w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-all shadow-md hover:shadow-lg"
                                    >
                                        <Plus size={18} />
                                        New Chat
                                    </Link>
                                </div>

                                <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
                                    {threads.length === 0 && (
                                        <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">
                                            No threads yet
                                        </div>
                                    )}

                                    {threads.map(thread => (
                                        <Link
                                            key={thread.claude_session_id}
                                            to={`/workspace/${workspaceId}/${thread.claude_session_id}`}
                                            onClick={() => setSelectedFile(null)}
                                            className={`block p-3 rounded-xl transition-all group relative ${threadId === thread.claude_session_id && !selectedFile
                                                ? 'bg-purple-50 dark:bg-gray-700 border-purple-200 dark:border-gray-600 border shadow-sm'
                                                : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 border border-transparent'
                                                }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <MessageSquare size={18} className={`mt-1 flex-shrink-0 ${threadId === thread.claude_session_id && !selectedFile ? 'text-purple-600 dark:text-yellow-500' : 'text-gray-400'
                                                    }`} />
                                                <div className="flex-1 min-w-0">
                                                    <h4 className={`text-sm font-medium truncate ${threadId === thread.claude_session_id && !selectedFile ? 'text-purple-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'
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
                            </>
                        ) : (
                            <FileExplorer
                                workspaceId={workspaceId!}
                                onFileSelect={handleFileSelect}
                                selectedFile={selectedFile}
                            />
                        )}
                    </div>
                </aside>

                {/* Main Content - Chat Panel */}
                <main className="flex-1 min-w-0 bg-gray-50 dark:bg-gray-900 p-4 flex flex-col">
                    {selectedFile ? (
                        <FileEditor
                            workspaceId={workspaceId!}
                            filePath={selectedFile}
                            onClose={handleCloseFile}
                            onSave={handleFileSave}
                        />
                    ) : threadId ? (
                        <ChatPanel
                            key={threadId} // Force remount on thread change
                            workspaceId={workspaceId!}
                            threadId={threadId}
                            onThreadCreated={handleThreadCreated}
                        />
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500">
                            <div className="w-24 h-24 bg-gray-200 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                                {activeTab === 'files' ? <FileText size={40} /> : <MessageSquare size={40} />}
                            </div>
                            <h2 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">
                                {activeTab === 'files' ? 'Select a file' : 'Select a conversation'}
                            </h2>
                            <p className="max-w-sm text-center">
                                {activeTab === 'files'
                                    ? 'Choose a file from the sidebar to view or edit.'
                                    : 'Choose a thread from the sidebar or start a new chat to begin working in this workspace.'}
                            </p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    )
}
