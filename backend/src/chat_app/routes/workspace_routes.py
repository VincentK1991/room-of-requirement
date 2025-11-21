"""REST API endpoints for workspace and thread management."""

from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

from chat_app.db.workspace_store import WorkspaceStore
from chat_app.db.workspace_thread_store import WorkspaceThreadStore
from chat_app.dependencies.workspace_folder import (
    cleanup_execution_environment_folder,
)
from chat_app.services.file_service import FileService
from chat_app.services.workspace_service import WorkspaceService

router = APIRouter(prefix="/api", tags=["workspaces"])

# Global store instances
_workspace_store: WorkspaceStore | None = None
_workspace_thread_store: WorkspaceThreadStore | None = None
_file_service: FileService | None = None


def get_workspace_store() -> WorkspaceStore:
    """Get the global workspace store instance."""
    global _workspace_store
    if _workspace_store is None:
        raise RuntimeError(
            "WorkspaceStore not initialized. Call init_workspace_store first."
        )
    return _workspace_store


def get_workspace_thread_store() -> WorkspaceThreadStore:
    """Get the global workspace thread store instance."""
    global _workspace_thread_store
    if _workspace_thread_store is None:
        raise RuntimeError(
            "WorkspaceThreadStore not initialized. Call init_workspace_thread_store first."
        )
    return _workspace_thread_store


def init_workspace_store(workspace_store: WorkspaceStore):
    """Initialize the global workspace store instance."""
    global _workspace_store
    _workspace_store = workspace_store


def init_workspace_thread_store(workspace_thread_store: WorkspaceThreadStore):
    """Initialize the global workspace thread store instance."""
    global _workspace_thread_store
    _workspace_thread_store = workspace_thread_store


def get_file_service() -> FileService:
    """Get the global file service instance."""
    global _file_service
    if _file_service is None:
        raise RuntimeError("FileService not initialized. Call init_file_service first.")
    return _file_service


def init_file_service(file_service: FileService):
    """Initialize the global file service instance."""
    global _file_service
    _file_service = file_service


class CreateWorkspaceRequest(BaseModel):
    """Request model for creating a workspace."""

    name: str
    description: str = ""


class UpdateWorkspaceRequest(BaseModel):
    """Request model for updating a workspace."""

    name: Optional[str] = None
    description: Optional[str] = None


class CreateThreadRequest(BaseModel):
    """Request model for creating a thread."""

    title: Optional[str] = None


class ChatRequest(BaseModel):
    """Request model for chat messages."""

    message: str


class SaveFileRequest(BaseModel):
    """Request model for saving a file."""

    content: str


class CreateDirectoryRequest(BaseModel):
    path: str


class MoveFileRequest(BaseModel):
    source: str
    destination: str


@router.get("/workspaces")
async def list_workspaces(
    limit: int = 12,
    skip: int = 0,
    workspace_store: WorkspaceStore = Depends(get_workspace_store),
):
    """
    List all workspaces with pagination.

    Args:
        limit: Maximum number of workspaces to return
        skip: Number of workspaces to skip (for pagination)
        workspace_store: Injected workspace store

    Returns:
        List of workspaces
    """
    workspaces = await workspace_store.list_workspaces(limit=limit, skip=skip)
    return [w.model_dump(by_alias=True) for w in workspaces]


@router.post("/workspaces")
async def create_workspace(
    request: CreateWorkspaceRequest,
    workspace_store: WorkspaceStore = Depends(get_workspace_store),
):
    """
    Create a new workspace.

    Args:
        request: Workspace creation request
        workspace_store: Injected workspace store

    Returns:
        The created workspace
    """
    from chat_app.db.models import Workspace

    workspace = Workspace(
        name=request.name,
        description=request.description,
    )

    created = await workspace_store.create_workspace(workspace)
    return created.model_dump(by_alias=True)


@router.get("/workspaces/{workspace_id}")
async def get_workspace(
    workspace_id: str, workspace_store: WorkspaceStore = Depends(get_workspace_store)
):
    """
    Get a workspace by ID.

    Args:
        workspace_id: The workspace ID
        workspace_store: Injected workspace store

    Returns:
        The workspace details

    Raises:
        HTTPException: If workspace not found
    """
    workspace = await workspace_store.get_workspace(workspace_id)
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")

    return workspace.model_dump(by_alias=True)


@router.put("/workspaces/{workspace_id}")
async def update_workspace(
    workspace_id: str,
    request: UpdateWorkspaceRequest,
    workspace_store: WorkspaceStore = Depends(get_workspace_store),
):
    """
    Update a workspace.

    Args:
        workspace_id: The workspace ID
        request: Workspace update request
        workspace_store: Injected workspace store

    Returns:
        Success status

    Raises:
        HTTPException: If workspace not found
    """
    updates = {}
    if request.name is not None:
        updates["name"] = request.name
    if request.description is not None:
        updates["description"] = request.description

    success = await workspace_store.update_workspace(workspace_id, updates)
    if not success:
        raise HTTPException(status_code=404, detail="Workspace not found")

    return {"success": True}


@router.delete("/workspaces/{workspace_id}")
async def delete_workspace(
    workspace_id: str, workspace_store: WorkspaceStore = Depends(get_workspace_store)
):
    """
    Delete a workspace.

    Args:
        workspace_id: The workspace ID
        workspace_store: Injected workspace store

    Returns:
        Success status

    Raises:
        HTTPException: If workspace not found
    """
    success = await workspace_store.delete_workspace(workspace_id)
    if not success:
        raise HTTPException(status_code=404, detail="Workspace not found")

    return {"success": True}


@router.get("/workspaces/{workspace_id}/threads")
async def list_workspace_threads(
    workspace_id: str,
    limit: int = 20,
    skip: int = 0,
    workspace_thread_store: WorkspaceThreadStore = Depends(get_workspace_thread_store),
):
    """
    List all threads in a workspace.

    Args:
        workspace_id: The workspace ID
        limit: Maximum number of threads to return
        skip: Number of threads to skip (for pagination)
        workspace_thread_store: Injected workspace thread store

    Returns:
        List of threads
    """
    threads = await workspace_thread_store.list_threads(
        workspace_id=workspace_id, limit=limit, skip=skip
    )
    return [thread.model_dump(by_alias=True) for thread in threads]


@router.post("/workspaces/{workspace_id}/threads")
async def create_workspace_thread(
    workspace_id: str,
    request: CreateThreadRequest,
    workspace_store: WorkspaceStore = Depends(get_workspace_store),
):
    """
    Create a new thread in a workspace.

    Note: The actual thread (session) is created when the first message is sent.
    This endpoint just validates the workspace exists.

    Args:
        workspace_id: The workspace ID
        request: Thread creation request
        workspace_store: Injected workspace store

    Returns:
        Thread creation status

    Raises:
        HTTPException: If workspace not found
    """
    workspace = await workspace_store.get_workspace(workspace_id)
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")

    return {
        "success": True,
        "message": "Thread will be created on first message",
        "thread_id": "pending",
    }


@router.get("/workspaces/{workspace_id}/threads/{thread_id}")
async def get_workspace_thread(
    workspace_id: str,
    thread_id: str,
    workspace_thread_store: WorkspaceThreadStore = Depends(get_workspace_thread_store),
):
    """
    Get a thread and its messages.

    Args:
        workspace_id: The workspace ID
        thread_id: The thread ID (claude_session_id)
        workspace_thread_store: Injected workspace thread store

    Returns:
        Thread details with messages

    Raises:
        HTTPException: If thread not found or doesn't belong to workspace
    """
    thread = await workspace_thread_store.get_thread(thread_id)
    if not thread or thread.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Thread not found")

    messages = await workspace_thread_store.get_thread_messages(thread_id)

    return {
        "session": thread.model_dump(by_alias=True),
        "messages": [msg.model_dump(by_alias=True) for msg in messages],
    }


@router.delete("/workspaces/{workspace_id}/threads/{thread_id}")
async def delete_workspace_thread(
    workspace_id: str,
    thread_id: str,
    workspace_thread_store: WorkspaceThreadStore = Depends(get_workspace_thread_store),
):
    """
    Delete a thread from a workspace.

    Args:
        workspace_id: The workspace ID
        thread_id: The thread ID (claude_session_id)
        workspace_thread_store: Injected workspace thread store

    Returns:
        Success status

    Raises:
        HTTPException: If thread not found or doesn't belong to workspace
    """
    thread = await workspace_thread_store.get_thread(thread_id)
    if not thread or thread.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Thread not found")

    # Get execution environment before deletion
    execution_environment = thread.execution_environment

    # Delete the thread and all its messages
    success = await workspace_thread_store.delete_thread(thread_id)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to delete thread")

    # Clean up the execution environment folder
    cleanup_execution_environment_folder(workspace_id, execution_environment)

    return {"success": True}


@router.post("/workspaces/{workspace_id}/threads/{thread_id}/chat")
async def chat_in_workspace_thread(
    workspace_id: str,
    thread_id: str,
    request: ChatRequest,
):
    """
    Send a message in a workspace thread with SSE streaming.

    Args:
        workspace_id: The workspace ID
        thread_id: The thread ID (claude_session_id) or "pending" for new thread
        request: Chat request with message

    Returns:
        StreamingResponse with Server-Sent Events
    """
    workspace_store = get_workspace_store()
    workspace_thread_store = get_workspace_thread_store()

    # Create workspace service
    workspace_service = WorkspaceService(workspace_store, workspace_thread_store)

    # Handle thread_id - convert "pending" to None
    actual_thread_id = None if thread_id == "pending" else thread_id

    # Stream chat (workspace service manages execution environments)
    async def generate():
        async for event in workspace_service.chat_in_workspace(
            workspace_id, request.message, actual_thread_id
        ):
            yield event

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*",
        },
    )


@router.post("/workspaces/{workspace_id}/threads/{thread_id}/files/upload")
async def upload_file(
    workspace_id: str,
    thread_id: str,
    file: UploadFile = File(...),
):
    """
    Upload a file to the thread's execution environment.

    Args:
        workspace_id: The workspace ID
        thread_id: The thread ID (claude_session_id)
        file: File to upload

    Returns:
        Success status and file metadata
    """
    file_service = get_file_service()

    try:
        file_meta = await file_service.upload_file(workspace_id, thread_id, file)
        return {"success": True, "file": file_meta.model_dump(by_alias=True)}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workspaces/{workspace_id}/threads/{thread_id}/files/download")
async def download_conversation_file(
    workspace_id: str,
    thread_id: str,
    path: str,
    file_service: FileService = Depends(get_file_service),
):
    """Download a file from the conversation's execution environment."""
    print(f"DEBUG: Downloading file path={path} for thread={thread_id}")
    try:
        file_path, filename = await file_service.read_conversation_file(
            workspace_id, thread_id, path
        )
        return FileResponse(
            path=str(file_path),
            filename=filename,
            media_type="application/octet-stream",
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")


@router.get("/workspaces/{workspace_id}/threads/{thread_id}/files/{filename}")
async def download_file(workspace_id: str, thread_id: str, filename: str):
    """
    Download a file from the thread's execution environment.

    Args:
        workspace_id: The workspace ID
        thread_id: The thread ID (claude_session_id)
        filename: Filename to download

    Returns:
        File as download
    """
    file_service = get_file_service()

    try:
        file_path, mime_type = await file_service.download_file(
            workspace_id, thread_id, filename
        )
        return FileResponse(path=file_path, media_type=mime_type, filename=filename)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.delete("/workspaces/{workspace_id}/threads/{thread_id}/files/{filename}")
async def delete_file(workspace_id: str, thread_id: str, filename: str):
    """
    Delete a file from the thread's execution environment.

    Args:
        workspace_id: The workspace ID
        thread_id: The thread ID (claude_session_id)
        filename: Filename to delete

    Returns:
        Success status
    """
    file_service = get_file_service()

    try:
        await file_service.delete_file(workspace_id, thread_id, filename)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/workspaces/{workspace_id}/files")
async def list_workspace_files(
    workspace_id: str,
    path: str = "",
):
    """
    List files in the workspace root.

    Args:
        workspace_id: The workspace ID
        path: Optional subdirectory path

    Returns:
        List of files
    """
    file_service = get_file_service()
    return await file_service.list_workspace_files(workspace_id, path)


@router.get("/workspaces/{workspace_id}/files/content")
async def read_workspace_file(
    workspace_id: str,
    path: str,
):
    """
    Read a file from the workspace root.

    Args:
        workspace_id: The workspace ID
        path: File path

    Returns:
        File content
    """
    file_service = get_file_service()
    try:
        content = await file_service.read_workspace_file(workspace_id, path)
        return {"content": content}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/workspaces/{workspace_id}/files/content")
async def save_workspace_file(
    workspace_id: str,
    path: str,
    request: SaveFileRequest,
):
    """
    Save a file to the workspace root.

    Args:
        workspace_id: The workspace ID
        path: File path
        request: Save request with content

    Returns:
        Success status
    """
    file_service = get_file_service()
    try:
        await file_service.save_workspace_file(workspace_id, path, request.content)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/workspaces/{workspace_id}/files/directory")
async def create_workspace_directory(
    workspace_id: str,
    request: CreateDirectoryRequest,
    file_service: FileService = Depends(get_file_service),
):
    """Create a directory in the workspace root."""
    try:
        await file_service.create_workspace_directory(workspace_id, request.path)
        return {"success": True}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/workspaces/{workspace_id}/files")
async def delete_workspace_file(
    workspace_id: str,
    path: str,
    file_service: FileService = Depends(get_file_service),
):
    """Delete a file or directory from the workspace root."""
    try:
        await file_service.delete_workspace_file(workspace_id, path)
        return {"success": True}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/workspaces/{workspace_id}/files/move")
async def move_workspace_file(
    workspace_id: str,
    request: MoveFileRequest,
    file_service: FileService = Depends(get_file_service),
):
    """Move or rename a file or directory in the workspace root."""
    try:
        await file_service.move_workspace_file(
            workspace_id, request.source, request.destination
        )
        return {"success": True}
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Source file not found")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/workspaces/{workspace_id}/threads/{thread_id}/upload")
async def upload_conversation_file(
    workspace_id: str,
    thread_id: str,
    file: UploadFile = File(...),
    file_service: FileService = Depends(get_file_service),
):
    """Upload a file to the conversation's user_uploaded_file folder."""
    try:
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename is required")

        result = await file_service.upload_conversation_file(
            workspace_id, thread_id, file, file.filename
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


@router.get("/workspaces/{workspace_id}/threads/{thread_id}/files")
async def list_conversation_files(
    workspace_id: str,
    thread_id: str,
    path: Optional[str] = "",
    file_service: FileService = Depends(get_file_service),
):
    """List files in the conversation's execution environment."""
    print("here is the list conversation file")
    try:
        files = await file_service.list_conversation_files(
            workspace_id, thread_id, path or ""
        )
        return {"files": files}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list files: {str(e)}")
