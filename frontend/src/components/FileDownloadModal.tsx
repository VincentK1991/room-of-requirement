import { useState, useEffect, useCallback } from 'react'
import { X, Download, Folder, FileText, ChevronRight, Loader2 } from 'lucide-react'
import { listConversationFiles, downloadConversationFile } from '../api/workspaceService'

interface FileItem {
    name: string
    type: 'file' | 'directory'
    path: string
    size: number
}

interface FileDownloadModalProps {
    isOpen: boolean
    onClose: () => void
    workspaceId: string
    threadId: string
}

export const FileDownloadModal = ({
    isOpen,
    onClose,
    workspaceId,
    threadId,
}: FileDownloadModalProps) => {
    const [files, setFiles] = useState<FileItem[]>([])
    const [currentPath, setCurrentPath] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const loadFiles = useCallback(async (path: string) => {
        setLoading(true)
        setError(null)
        try {
            const result = await listConversationFiles(workspaceId, threadId, path)
            setFiles(result.files as FileItem[])
            setCurrentPath(path)
        } catch (err) {
            setError('Failed to load files')
            console.error('Failed to load files:', err)
        } finally {
            setLoading(false)
        }
    }, [workspaceId, threadId])

    useEffect(() => {
        if (isOpen && threadId !== 'pending') {
            loadFiles('')
        }
    }, [isOpen, threadId, loadFiles])

    const handleDownload = async (filePath: string) => {
        console.log('handleDownload called for:', filePath)
        try {
            await downloadConversationFile(workspaceId, threadId, filePath)
            console.log('downloadConversationFile completed')
        } catch (err) {
            alert('Failed to download file')
            console.error('Download failed:', err)
        }
    }

    const handleNavigate = (item: FileItem) => {
        if (item.type === 'directory') {
            loadFiles(item.path)
        } else {
            handleDownload(item.path)
        }
    }

    const handleGoUp = () => {
        const parentPath = currentPath.split('/').slice(0, -1).join('/')
        loadFiles(parentPath)
    }

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '-'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col relative">
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                            Download Files
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {currentPath || '/ (root)'}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="flex items-center justify-center h-32">
                            <Loader2 size={32} className="animate-spin text-purple-500" />
                        </div>
                    ) : error ? (
                        <div className="text-center text-red-500 py-8">{error}</div>
                    ) : files.length === 0 ? (
                        <div className="text-center text-gray-400 py-8">No files found</div>
                    ) : (
                        <div className="space-y-1">
                            {currentPath && (
                                <button
                                    onClick={handleGoUp}
                                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                >
                                    <ChevronRight size={16} className="rotate-180 text-gray-400" />
                                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                                        ..
                                    </span>
                                </button>
                            )}
                            {files.map((file) => (
                                <button
                                    key={file.path}
                                    onClick={() => handleNavigate(file)}
                                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                                >
                                    {file.type === 'directory' ? (
                                        <Folder size={20} className="text-blue-400 flex-shrink-0" />
                                    ) : (
                                        <FileText size={20} className="text-gray-400 flex-shrink-0" />
                                    )}
                                    <span className="flex-1 text-left text-sm text-gray-700 dark:text-gray-200 truncate">
                                        {file.name}
                                    </span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                                        {file.type === 'file' && formatFileSize(file.size)}
                                    </span>
                                    {file.type === 'file' && (
                                        <Download
                                            size={16}
                                            className="text-gray-400 group-hover:text-purple-500 flex-shrink-0"
                                        />
                                    )}
                                    {file.type === 'directory' && (
                                        <ChevronRight
                                            size={16}
                                            className="text-gray-400 flex-shrink-0"
                                        />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    )
}
