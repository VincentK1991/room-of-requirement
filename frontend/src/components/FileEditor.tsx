import { useState, useEffect, useRef } from 'react'
import { Save, FileText, Eye, Code, X } from 'lucide-react'
import Editor from '@monaco-editor/react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { readWorkspaceFile, saveWorkspaceFile } from '../api/workspaceService'

interface FileEditorProps {
    workspaceId: string
    filePath: string | null
    onClose: () => void
    onSave?: () => void
}

export const FileEditor = ({ workspaceId, filePath, onClose, onSave }: FileEditorProps) => {
    const [content, setContent] = useState('')
    const [originalContent, setOriginalContent] = useState('')
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [mode, setMode] = useState<'edit' | 'preview'>('edit')
    const editorRef = useRef<any>(null)

    useEffect(() => {
        if (!filePath || filePath === 'new') {
            setContent('')
            setOriginalContent('')
            return
        }

        const loadFile = async () => {
            try {
                setLoading(true)
                const data = await readWorkspaceFile(workspaceId, filePath)
                setContent(data.content)
                setOriginalContent(data.content)
            } catch (err) {
                console.error('Failed to load file:', err)
            } finally {
                setLoading(false)
            }
        }

        loadFile()
    }, [workspaceId, filePath])

    const handleSave = async () => {
        if (!filePath) return

        try {
            setSaving(true)

            let targetPath = filePath
            if (filePath === 'new') {
                const name = prompt('Enter file path (e.g., .claude/skills/my-skill.md):')
                if (!name) {
                    setSaving(false)
                    return
                }
                targetPath = name
            }

            await saveWorkspaceFile(workspaceId, targetPath, content)
            setOriginalContent(content)
            if (onSave) onSave()
        } catch (err) {
            console.error('Failed to save file:', err)
            alert('Failed to save file')
        } finally {
            setSaving(false)
        }
    }

    const handleEditorDidMount = (editor: any) => {
        editorRef.current = editor
    }

    const getLanguage = (path: string) => {
        if (path.endsWith('.md')) return 'markdown'
        if (path.endsWith('.json')) return 'json'
        if (path.endsWith('.ts') || path.endsWith('.tsx')) return 'typescript'
        if (path.endsWith('.js') || path.endsWith('.jsx')) return 'javascript'
        if (path.endsWith('.py')) return 'python'
        return 'plaintext'
    }

    const isMarkdown = filePath?.endsWith('.md') || filePath === 'new'

    if (!filePath) {
        return (
            <div className="h-full flex items-center justify-center text-gray-400">
                <div className="text-center">
                    <FileText size={48} className="mx-auto mb-2 opacity-50" />
                    <p>Select a file to view or edit</p>
                </div>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center text-gray-400">
                Loading...
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-900">
            <div className="flex items-center justify-between p-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                        {filePath === 'new' ? 'New File' : filePath}
                    </span>
                    {content !== originalContent && (
                        <span className="text-xs text-amber-500 font-medium">* Unsaved</span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {isMarkdown && (
                        <div className="flex bg-gray-200 dark:bg-gray-700 rounded p-0.5 mr-2">
                            <button
                                onClick={() => setMode('edit')}
                                className={`p-1 rounded ${mode === 'edit' ? 'bg-white dark:bg-gray-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                title="Edit"
                            >
                                <Code size={16} />
                            </button>
                            <button
                                onClick={() => setMode('preview')}
                                className={`p-1 rounded ${mode === 'preview' ? 'bg-white dark:bg-gray-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                title="Preview"
                            >
                                <Eye size={16} />
                            </button>
                        </div>
                    )}
                    <button
                        onClick={handleSave}
                        disabled={saving || (content === originalContent && filePath !== 'new')}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded text-sm font-medium transition-colors ${saving || (content === originalContent && filePath !== 'new')
                            ? 'bg-gray-200 text-gray-400 dark:bg-gray-700 dark:text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                            }`}
                    >
                        <Save size={14} />
                        {saving ? 'Saving...' : 'Save'}
                    </button>
                    <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                        title="Close File"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-hidden relative">
                {mode === 'edit' ? (
                    <Editor
                        height="100%"
                        defaultLanguage={getLanguage(filePath)}
                        path={filePath === 'new' ? undefined : filePath}
                        value={content}
                        onChange={(value) => setContent(value || '')}
                        onMount={handleEditorDidMount}
                        theme="vs-dark"
                        options={{
                            minimap: { enabled: false },
                            fontSize: 14,
                            wordWrap: 'on',
                            scrollBeyondLastLine: false,
                            automaticLayout: true,
                        }}
                    />
                ) : (
                    <div className="h-full overflow-auto p-8 prose dark:prose-invert max-w-none bg-white dark:bg-gray-900">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {content}
                        </ReactMarkdown>
                    </div>
                )}
            </div>
        </div>
    )
}
