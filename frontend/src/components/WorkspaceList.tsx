import { useState, useEffect } from 'react'
import { WorkspaceCard } from './WorkspaceCard'
import { listWorkspaces, createWorkspace } from '../api/workspaceService'
import type { Workspace, CreateWorkspaceRequest } from '../types/workspace'
import { Plus, Loader2 } from 'lucide-react'

export const WorkspaceList = () => {
    const [workspaces, setWorkspaces] = useState<Workspace[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [showCreateModal, setShowCreateModal] = useState(false)

    const loadWorkspaces = async () => {
        try {
            setLoading(true)
            const data = await listWorkspaces(20, 0)
            setWorkspaces(data)
            setError(null)
        } catch (err: any) {
            setError(err.message || 'Failed to load workspaces')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadWorkspaces()
    }, [])

    const handleCreateWorkspace = async (request: CreateWorkspaceRequest) => {
        try {
            await createWorkspace(request)
            setShowCreateModal(false)
            loadWorkspaces()
        } catch (err: any) {
            setError(err.message || 'Failed to create workspace')
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-10 flex items-center justify-between">
                    <div>
                        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2 bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 dark:from-yellow-400 dark:to-orange-500">
                            Room of Requirement
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400">
                            Your persistent AI workspaces
                        </p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                    >
                        <Plus size={20} />
                        New Workspace
                    </button>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-6 p-4 rounded-lg bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
                        {error}
                    </div>
                )}

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center items-center py-20">
                        <Loader2 className="animate-spin text-purple-600 dark:text-yellow-500" size={48} />
                    </div>
                )}

                {/* Workspace Grid */}
                {!loading && workspaces.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {workspaces.map((workspace) => (
                            <WorkspaceCard key={workspace._id} workspace={workspace} />
                        ))}
                    </div>
                )}

                {/* Empty State */}
                {!loading && workspaces.length === 0 && (
                    <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="mb-4 text-6xl">🏰</div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                            No workspaces yet
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
                            Create your first workspace to start chatting with persistent context.
                        </p>
                        <button
                            onClick={() => setShowCreateModal(true)}
                            className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-md transition-all"
                        >
                            Create Workspace
                        </button>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <CreateWorkspaceModal
                    onClose={() => setShowCreateModal(false)}
                    onCreate={handleCreateWorkspace}
                />
            )}
        </div>
    )
}

interface CreateWorkspaceModalProps {
    onClose: () => void
    onCreate: (request: CreateWorkspaceRequest) => void
}

const CreateWorkspaceModal = ({ onClose, onCreate }: CreateWorkspaceModalProps) => {
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (name.trim()) {
            onCreate({ name: name.trim(), description: description.trim() })
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl border border-gray-200 dark:border-gray-700">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                    Create New Workspace
                </h2>
                <form onSubmit={handleSubmit}>
                    <div className="mb-5">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Name
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-yellow-500 transition-all"
                            placeholder="e.g., Project Phoenix"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="mb-8">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Description
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-yellow-500 transition-all resize-none"
                            placeholder="What is this workspace for?"
                            rows={3}
                        />
                    </div>
                    <div className="flex gap-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all"
                        >
                            Create Workspace
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
