"""Service for managing files in execution environments."""

import mimetypes
import os
import shutil
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile

from chat_app.db.models import FileMetadata, WorkspaceThread
from chat_app.db.workspace_thread_store import WorkspaceThreadStore
from chat_app.dependencies.workspace_folder import get_execution_environment_folder


class FileService:
    """Service for managing files in execution environments."""

    def __init__(self, workspace_thread_store: WorkspaceThreadStore):
        self.workspace_thread_store = workspace_thread_store

    async def upload_file(
        self, workspace_id: str, thread_id: str, file: UploadFile
    ) -> FileMetadata:
        """
        Upload a file to the thread's execution environment.

        Args:
            workspace_id: The workspace ID
            thread_id: The thread ID (claude_session_id)
            file: File to upload

        Returns:
            FileMetadata of uploaded file

        Raises:
            ValueError: If thread not found or file invalid
        """
        # Get thread to find execution environment
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            thread_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Thread not found")

        # Get execution environment folder
        env_folder = get_execution_environment_folder(thread.execution_environment)

        # Ensure filename is safe
        if not file.filename:
            raise ValueError("Filename is required")

        filename = os.path.basename(file.filename)
        file_path = env_folder / filename

        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Create metadata
        file_size = os.path.getsize(file_path)
        mime_type, _ = mimetypes.guess_type(filename)
        mime_type = mime_type or "application/octet-stream"
        file_type = Path(filename).suffix.lstrip(".")

        metadata = FileMetadata(
            filename=filename,
            file_size=file_size,
            file_type=file_type,
            mime_type=mime_type,
        )

        # Save metadata to thread
        await self.workspace_thread_store.add_file_metadata(thread_id, metadata)

        return metadata

    async def list_files(self, workspace_id: str, thread_id: str) -> list[FileMetadata]:
        """
        List all files in the thread's execution environment.

        Args:
            workspace_id: The workspace ID
            thread_id: The thread ID (claude_session_id)

        Returns:
            List of file metadata

        Raises:
            ValueError: If thread not found
        """
        # Get thread
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            thread_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Thread not found")

        return thread.files

    async def download_file(
        self, workspace_id: str, thread_id: str, filename: str
    ) -> Tuple[Path, str]:
        """
        Get file path and media type for download.

        Args:
            workspace_id: The workspace ID
            thread_id: The thread ID (claude_session_id)
            filename: Filename to download

        Returns:
            Tuple of (file_path, media_type)

        Raises:
            ValueError: If thread not found
            FileNotFoundError: If file not found
        """
        # Get thread
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            thread_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Thread not found")

        # Get execution environment folder
        env_folder = get_execution_environment_folder(thread.execution_environment)
        file_path = env_folder / filename

        if not file_path.exists():
            raise FileNotFoundError(f"File {filename} not found")

        # Get MIME type
        mime_type, _ = mimetypes.guess_type(filename)
        mime_type = mime_type or "application/octet-stream"

        return file_path, mime_type

    async def delete_file(self, workspace_id: str, thread_id: str, filename: str):
        """
        Delete a file from the thread's execution environment.

        Args:
            workspace_id: The workspace ID
            thread_id: The thread ID (claude_session_id)
            filename: Filename to delete

        Raises:
            ValueError: If thread not found
        """
        # Get thread
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            thread_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Thread not found")

        # Get execution environment folder
        env_folder = get_execution_environment_folder(thread.execution_environment)
        file_path = env_folder / filename

        # Delete file if exists
        if file_path.exists():
            os.remove(file_path)

        # Remove metadata
        await self.workspace_thread_store.remove_file_metadata(thread_id, filename)
