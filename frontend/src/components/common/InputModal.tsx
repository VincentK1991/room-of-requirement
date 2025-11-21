import React, { useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'

interface InputModalProps {
    isOpen: boolean
    onClose: () => void
    onSubmit: (value: string) => void
    title: string
    initialValue?: string
    placeholder?: string
    submitLabel?: string
}

export const InputModal = ({
    isOpen,
    onClose,
    onSubmit,
    title,
    initialValue = '',
    placeholder = '',
    submitLabel = 'Submit'
}: InputModalProps) => {
    const [value, setValue] = useState(initialValue)
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (isOpen) {
            // Focus input and reset value after a short delay to ensure modal is rendered
            // and avoid "setState synchronously within an effect" warning
            const timer = setTimeout(() => {
                setValue(initialValue)
                inputRef.current?.focus()
                inputRef.current?.select()
            }, 50)
            return () => clearTimeout(timer)
        }
    }, [isOpen, initialValue])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (value.trim()) {
            onSubmit(value.trim())
            onClose()
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                    <X size={20} />
                </button>

                <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">{title}</h2>

                <form onSubmit={handleSubmit}>
                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder={placeholder}
                        className="w-full px-4 py-2 mb-6 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                    />

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!value.trim()}
                            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
