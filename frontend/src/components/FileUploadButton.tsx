import { useRef, useState } from 'react'
import { Upload, Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { uploadConversationFile } from '../api/workspaceService'

interface FileUploadButtonProps {
    workspaceId: string
    threadId: string
    disabled?: boolean
    onUploadComplete?: (result: { path: string; filename: string }) => void
}

export const FileUploadButton = ({
    workspaceId,
    threadId,
    disabled = false,
    onUploadComplete,
}: FileUploadButtonProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle')

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file || threadId === 'pending') return

        setUploading(true)
        setUploadStatus('idle')

        try {
            const result = await uploadConversationFile(workspaceId, threadId, file)
            setUploadStatus('success')
            if (onUploadComplete) {
                onUploadComplete(result)
            }
            // Reset after 2 seconds
            setTimeout(() => setUploadStatus('idle'), 2000)
        } catch (error) {
            console.error('Upload failed:', error)
            setUploadStatus('error')
            // Reset after 2 seconds
            setTimeout(() => setUploadStatus('idle'), 2000)
        } finally {
            setUploading(false)
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
    }

    const getIcon = () => {
        if (uploading) return <Loader2 size={20} className="animate-spin" />
        if (uploadStatus === 'success') return <CheckCircle2 size={20} className="text-green-500" />
        if (uploadStatus === 'error') return <XCircle size={20} className="text-red-500" />
        return <Upload size={20} />
    }

    const getTooltip = () => {
        if (threadId === 'pending') return 'Send a message first to upload files'
        if (uploading) return 'Uploading...'
        if (uploadStatus === 'success') return 'Upload successful!'
        if (uploadStatus === 'error') return 'Upload failed'
        return 'Upload file'
    }

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                disabled={disabled || uploading || threadId === 'pending'}
            />
            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || uploading || threadId === 'pending'}
                className={`p-3 rounded-xl transition-all duration-200 ${disabled || uploading || threadId === 'pending'
                        ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                title={getTooltip()}
            >
                {getIcon()}
            </button>
        </>
    )
}
