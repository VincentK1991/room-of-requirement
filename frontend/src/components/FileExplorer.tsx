import { useState, useEffect, useCallback, useRef } from 'react'
import { Folder, FileText, ChevronRight, ChevronDown, Plus, RefreshCw, FolderPlus, Edit2, Trash2, MoreVertical } from 'lucide-react'
import { listWorkspaceFiles, createWorkspaceDirectory, deleteWorkspaceFile, moveWorkspaceFile } from '../api/workspaceService'
import { InputModal } from './common/InputModal'

interface FileNode {
    name: string
    type: 'file' | 'directory'
    path: string
    children?: FileNode[]
}

interface FileExplorerProps {
    workspaceId: string
    onFileSelect: (path: string) => void
    selectedFile: string | null
}

interface ContextMenuState {
    x: number
    y: number
    node: FileNode | null
}

type ModalType = 'createFolder' | 'createFile' | 'rename' | null

export const FileExplorer = ({ workspaceId, onFileSelect, selectedFile }: FileExplorerProps) => {
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['.claude', '.claude/skills']))
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [allFiles, setAllFiles] = useState<FileNode[]>([])
    const [fileTree, setFileTree] = useState<FileNode[]>([])
    const [loading, setLoading] = useState(true)
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
    const contextMenuRef = useRef<HTMLDivElement>(null)

    // Modal State
    const [modalType, setModalType] = useState<ModalType>(null)
    const [modalInitialValue, setModalInitialValue] = useState('')
    const [modalTitle, setModalTitle] = useState('')
    const [modalTargetNode, setModalTargetNode] = useState<FileNode | null>(null)

    // Helper function to build the tree structure from a flat list of files
    const buildFileTree = (files: FileNode[]): FileNode[] => {
        const tree: FileNode[] = []
        const pathMap: { [key: string]: FileNode } = {}

        // Initialize pathMap and add root level items
        files.forEach(file => {
            pathMap[file.path] = { ...file, children: file.type === 'directory' ? [] : undefined }
            const parts = file.path.split('/')
            if (parts.length === 1) { // Root level files/directories
                tree.push(pathMap[file.path])
            }
        })

        // Populate children
        files.forEach(file => {
            const parentPath = file.path.substring(0, file.path.lastIndexOf('/'))
            if (parentPath && pathMap[parentPath] && pathMap[parentPath].type === 'directory') {
                pathMap[parentPath].children?.push(pathMap[file.path])
            }
        })

        // Sort children for consistent display (directories first, then alphabetically)
        const sortNodes = (nodes: FileNode[]) => {
            nodes.sort((a, b) => {
                if (a.type === 'directory' && b.type !== 'directory') return -1
                if (a.type !== 'directory' && b.type === 'directory') return 1
                return a.name.localeCompare(b.name)
            })
            nodes.forEach(node => {
                if (node.children) {
                    sortNodes(node.children)
                }
            })
        }

        sortNodes(tree)
        return tree
    }

    const loadFiles = useCallback(async (path: string = '') => {
        try {
            setLoading(true)
            const newFiles = await listWorkspaceFiles(workspaceId, path)

            setAllFiles((prev: FileNode[]) => {
                const existingPaths = new Set(prev.map((f: FileNode) => f.path));
                const updatedFiles = prev.filter((f: FileNode) => {
                    // If loading root, clear all existing files.
                    // If loading a subdirectory, keep files not under this path.
                    if (path === '') return false; // Clear all if loading root
                    return !f.path.startsWith(path + '/'); // Keep files not under the loaded path
                });

                const uniqueNewFiles = newFiles.filter((f: FileNode) => !existingPaths.has(f.path));
                const merged = [...updatedFiles, ...uniqueNewFiles];
                setFileTree(buildFileTree(merged));
                return merged;
            });
        } catch (err) {
            console.error(`Failed to load files for path ${path}:`, err)
        } finally {
            setLoading(false)
        }
    }, [workspaceId])

    const refreshAll = async () => {
        setAllFiles([])
        await loadFiles('')
        await loadFiles('.claude')
        await loadFiles('.claude/skills')
        // Re-load expanded folders
        for (const path of expandedFolders) {
            if (path !== '.claude' && path !== '.claude/skills') {
                await loadFiles(path)
            }
        }
    }

    useEffect(() => {
        // Initial load: root, .claude, and .claude/skills
        const initLoad = async () => {
            await loadFiles('')
            await loadFiles('.claude')
            await loadFiles('.claude/skills')
        }
        initLoad()
    }, [workspaceId, loadFiles])

    // Close context menu on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
                setContextMenu(null)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [])

    const toggleFolder = (path: string) => {
        const newExpanded = new Set(expandedFolders)
        if (newExpanded.has(path)) {
            newExpanded.delete(path)
        } else {
            newExpanded.add(path)
            loadFiles(path)
        }
        setExpandedFolders(newExpanded)
    }

    const handleContextMenu = (e: React.MouseEvent, node: FileNode) => {
        e.preventDefault()
        e.stopPropagation()
        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            node
        })
    }

    // Modal Handlers
    const openCreateFolderModal = (node?: FileNode) => {
        setModalTargetNode(node || null)
        setModalType('createFolder')
        setModalTitle('Create New Folder')
        setModalInitialValue('')
        setContextMenu(null)
    }

    const openCreateFileModal = (node?: FileNode) => {
        setModalTargetNode(node || null)
        setModalType('createFile')
        setModalTitle('Create New File')
        setModalInitialValue('')
        setContextMenu(null)
    }

    const openRenameModal = (node: FileNode) => {
        setModalTargetNode(node)
        setModalType('rename')
        setModalTitle('Rename')
        setModalInitialValue(node.name)
        setContextMenu(null)
    }

    const handleModalSubmit = async (value: string) => {
        if (!modalType) return

        try {
            if (modalType === 'createFolder') {
                const parentPath = modalTargetNode?.type === 'directory' ? modalTargetNode.path : ''
                const path = parentPath ? `${parentPath}/${value}` : value
                await createWorkspaceDirectory(workspaceId, path)
                await refreshAll()
            } else if (modalType === 'createFile') {
                const parentPath = modalTargetNode?.type === 'directory' ? modalTargetNode.path : ''
                const path = parentPath ? `${parentPath}/${value}` : value
                onFileSelect(path)
            } else if (modalType === 'rename' && modalTargetNode) {
                if (value === modalTargetNode.name) return
                const parentPath = modalTargetNode.path.substring(0, modalTargetNode.path.lastIndexOf('/'))
                const newPath = parentPath ? `${parentPath}/${value}` : value
                await moveWorkspaceFile(workspaceId, modalTargetNode.path, newPath)
                await refreshAll()
            }
        } catch (err) {
            alert(`Failed to ${modalType}: ` + (err as Error).message)
        }
        setModalType(null)
    }

    const handleDelete = async () => {
        if (!contextMenu?.node) return
        if (!confirm(`Are you sure you want to delete ${contextMenu.node.name}?`)) return

        try {
            await deleteWorkspaceFile(workspaceId, contextMenu.node.path)
            await refreshAll()
        } catch (err) {
            alert('Failed to delete: ' + (err as Error).message)
        }
        setContextMenu(null)
    }

    const renderNode = (node: FileNode, depth: number = 0) => {
        const isExpanded = expandedFolders.has(node.path)
        const isSelected = selectedFile === node.path

        return (
            <div key={node.path}>
                <div
                    className={`flex items-center gap-1 py-1 px-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 group relative ${isSelected ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-300' : 'text-gray-700 dark:text-gray-300'
                        }`}
                    style={{ paddingLeft: `${depth * 12 + 8}px` }}
                    onClick={() => {
                        if (node.type === 'directory') {
                            toggleFolder(node.path)
                        } else {
                            onFileSelect(node.path)
                        }
                    }}
                    onContextMenu={(e) => handleContextMenu(e, node)}
                >
                    {node.type === 'directory' && (
                        <span className="text-gray-400">
                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </span>
                    )}
                    {node.type === 'directory' ? (
                        <Folder size={14} className="text-blue-400" />
                    ) : (
                        <FileText size={14} className="text-gray-400" />
                    )}
                    <span className="text-sm truncate flex-1">{node.name}</span>

                    <button
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                        onClick={(e) => handleContextMenu(e, node)}
                    >
                        <MoreVertical size={12} />
                    </button>
                </div>

                {node.type === 'directory' && isExpanded && node.children && (
                    <div>
                        {node.children.map(child => renderNode(child, depth + 1))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full relative">
            <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Files</h3>
                <div className="flex gap-1">
                    <button
                        onClick={refreshAll}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-500"
                        title="Refresh"
                    >
                        <RefreshCw size={14} />
                    </button>
                    <button
                        onClick={() => openCreateFolderModal()}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-500"
                        title="New Folder"
                    >
                        <FolderPlus size={14} />
                    </button>
                    <button
                        onClick={() => onFileSelect('new')}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-500"
                        title="New File"
                    >
                        <Plus size={14} />
                    </button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto py-2" onClick={() => setContextMenu(null)}>
                {loading && fileTree.length === 0 ? (
                    <div className="text-center py-4 text-gray-400 text-xs">Loading...</div>
                ) : (
                    fileTree.map(node => renderNode(node))
                )}
            </div>

            {/* Context Menu */}
            {contextMenu && (
                <div
                    ref={contextMenuRef}
                    className="fixed bg-white dark:bg-gray-800 shadow-lg rounded-lg border border-gray-200 dark:border-gray-700 py-1 z-50 min-w-[160px]"
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                >
                    {contextMenu.node?.type === 'directory' && (
                        <>
                            <button
                                onClick={() => openCreateFileModal(contextMenu.node!)}
                                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                            >
                                <Plus size={14} /> New File
                            </button>
                            <button
                                onClick={() => openCreateFolderModal(contextMenu.node!)}
                                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                            >
                                <FolderPlus size={14} /> New Folder
                            </button>
                            <div className="border-t border-gray-200 dark:border-gray-700 my-1" />
                        </>
                    )}
                    <button
                        onClick={() => openRenameModal(contextMenu.node!)}
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                    >
                        <Edit2 size={14} /> Rename
                    </button>
                    <button
                        onClick={handleDelete}
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 text-red-600"
                    >
                        <Trash2 size={14} /> Delete
                    </button>
                </div>
            )}

            {/* Input Modal */}
            <InputModal
                isOpen={!!modalType}
                onClose={() => setModalType(null)}
                onSubmit={handleModalSubmit}
                title={modalTitle}
                initialValue={modalInitialValue}
                placeholder={modalType === 'createFolder' ? 'Folder name' : 'File name'}
                submitLabel={modalType === 'rename' ? 'Rename' : 'Create'}
            />
        </div>
    )
}
