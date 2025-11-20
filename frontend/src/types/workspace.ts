/**
 * TypeScript types for workspace and thread management.
 */

import type { SessionInfo } from './session'

/**
 * Workspace model.
 */
export interface Workspace {
    _id: string
    name: string
    description: string
    created_at: string
    updated_at: string
}

/**
 * Workspace thread (extends session).
 */
export interface WorkspaceThread extends SessionInfo {
    workspace_id?: string
}

/**
 * Request to create a workspace.
 */
export interface CreateWorkspaceRequest {
    name: string
    description?: string
}

/**
 * Request to update a workspace.
 */
export interface UpdateWorkspaceRequest {
    name?: string
    description?: string
}

/**
 * Request to create a thread.
 */
export interface CreateThreadRequest {
    title?: string
}

/**
 * Chat message request.
 */
export interface ChatRequest {
    message: string
}
