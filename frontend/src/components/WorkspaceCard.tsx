import { Link } from 'react-router-dom'
import type { Workspace } from '../types/workspace'
import { Folder, Clock } from 'lucide-react'

interface WorkspaceCardProps {
    workspace: Workspace
}

export const WorkspaceCard = ({ workspace }: WorkspaceCardProps) => {
    return (
        <Link
            to={`/workspace/${workspace._id}`}
            className="block group"
        >
            <div className="h-full bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-[1.02] hover:border-purple-300 dark:hover:border-yellow-500/50">
                <div className="flex items-start justify-between mb-4">
                    <div className="p-3 rounded-lg bg-purple-100 dark:bg-gray-700 text-purple-600 dark:text-yellow-500">
                        <Folder size={24} />
                    </div>
                </div>

                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-purple-600 dark:group-hover:text-yellow-500 transition-colors">
                    {workspace.name}
                </h3>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 line-clamp-2 h-10">
                    {workspace.description || 'No description provided.'}
                </p>

                <div className="flex items-center text-xs text-gray-500 dark:text-gray-500 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <Clock size={14} className="mr-1" />
                    <span>Created {new Date(workspace.created_at).toLocaleDateString()}</span>
                </div>
            </div>
        </Link>
    )
}
