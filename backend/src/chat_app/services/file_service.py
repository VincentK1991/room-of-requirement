"""Service for managing files in execution environments."""

import mimetypes
import os
import shutil
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile

from chat_app.db.models import FileMetadata, WorkspaceThread
from chat_app.db.workspace_thread_store import WorkspaceThreadStore
from chat_app.dependencies.workspace_folder import (
    get_execution_environment_folder,
    get_workspace_folder,
)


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
        env_folder = get_execution_environment_folder(
            workspace_id, thread.execution_environment
        )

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
        env_folder = get_execution_environment_folder(
            workspace_id, thread.execution_environment
        )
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
        env_folder = get_execution_environment_folder(
            workspace_id, thread.execution_environment
        )
        file_path = env_folder / filename

        # Delete file if exists
        if file_path.exists():
            os.remove(file_path)

        # Remove metadata
        await self.workspace_thread_store.remove_file_metadata(thread_id, filename)

    async def list_workspace_files(
        self, workspace_id: str, path: str = ""
    ) -> list[dict]:
        """
        List files in the workspace root (e.g. .claude/skills).

        Args:
            workspace_id: The workspace ID
            path: Subdirectory path (relative to workspace root)

        Returns:
            List of file info dicts
        """
        workspace_root = get_workspace_folder(workspace_id)
        target_dir = workspace_root / path

        if not target_dir.exists():
            return []

        files = []
        for item in target_dir.iterdir():
            files.append(
                {
                    "name": item.name,
                    "type": "directory" if item.is_dir() else "file",
                    "path": str(item.relative_to(workspace_root)),
                }
            )

        return sorted(files, key=lambda x: (x["type"] != "directory", x["name"]))

    async def read_workspace_file(self, workspace_id: str, path: str) -> str:
        """
        Read a text file from the workspace root.

        Args:
            workspace_id: The workspace ID
            path: File path relative to workspace root

        Returns:
            File content as string

        Raises:
            FileNotFoundError: If file not found
            ValueError: If path is invalid or outside workspace
        """
        workspace_root = get_workspace_folder(workspace_id)
        file_path = (workspace_root / path).resolve()

        # Security check: ensure path is within workspace root
        if not str(file_path).startswith(str(workspace_root.resolve())):
            raise ValueError("Invalid file path")

        if not file_path.exists() or not file_path.is_file():
            raise FileNotFoundError(f"File {path} not found")

        return file_path.read_text(encoding="utf-8")

    async def save_workspace_file(self, workspace_id: str, path: str, content: str):
        """
        Save a text file to the workspace root.

        Args:
            workspace_id: The workspace ID
            path: File path relative to workspace root
            content: File content

        Raises:
            ValueError: If path is invalid or outside workspace
        """
        workspace_root = get_workspace_folder(workspace_id)
        file_path = (workspace_root / path).resolve()

        # Security check: ensure path is within workspace root
        if not str(file_path).startswith(str(workspace_root.resolve())):
            raise ValueError("Invalid file path")

        # Create parent directories
        file_path.parent.mkdir(parents=True, exist_ok=True)

        file_path.write_text(content, encoding="utf-8")

    async def create_workspace_directory(self, workspace_id: str, path: str):
        """
        Create a directory in the workspace root recursively.

        Args:
            workspace_id: The workspace ID
            path: Directory path relative to workspace root

        Raises:
            ValueError: If path is invalid or outside workspace
        """
        workspace_root = get_workspace_folder(workspace_id)
        dir_path = (workspace_root / path).resolve()

        # Security check: ensure path is within workspace root
        if not str(dir_path).startswith(str(workspace_root.resolve())):
            raise ValueError("Invalid directory path")

        dir_path.mkdir(parents=True, exist_ok=True)

    async def delete_workspace_file(self, workspace_id: str, path: str):
        """
        Delete a file or directory from the workspace root.

        Args:
            workspace_id: The workspace ID
            path: Path relative to workspace root

        Raises:
            ValueError: If path is invalid or outside workspace
            FileNotFoundError: If path does not exist
        """
        workspace_root = get_workspace_folder(workspace_id)
        target_path = (workspace_root / path).resolve()

        # Security check: ensure path is within workspace root
        if not str(target_path).startswith(str(workspace_root.resolve())):
            raise ValueError("Invalid path")

        if not target_path.exists():
            raise FileNotFoundError(f"Path {path} not found")

        if target_path.is_dir():
            shutil.rmtree(target_path)
        else:
            target_path.unlink()

    async def move_workspace_file(
        self, workspace_id: str, source_path: str, dest_path: str
    ):
        """
        Move or rename a file or directory in the workspace root.

        Args:
            workspace_id: The workspace ID
            source_path: Source path relative to workspace root
            dest_path: Destination path relative to workspace root

        Raises:
            ValueError: If paths are invalid or outside workspace
            FileNotFoundError: If source does not exist
        """
        workspace_root = get_workspace_folder(workspace_id)
        src = (workspace_root / source_path).resolve()
        dst = (workspace_root / dest_path).resolve()

        # Security check: ensure paths are within workspace root
        root_str = str(workspace_root.resolve())
        if not str(src).startswith(root_str) or not str(dst).startswith(root_str):
            raise ValueError("Invalid path")

        if not src.exists():
            raise FileNotFoundError(f"Source {source_path} not found")

        # Ensure destination parent exists
        dst.parent.mkdir(parents=True, exist_ok=True)

        shutil.move(src, dst)

    async def upload_conversation_file(
        self, workspace_id: str, conversation_id: str, file: UploadFile, filename: str
    ) -> dict:
        """
        Upload a file to the conversation's user_uploaded_file folder.

        Args:
            workspace_id: The workspace ID
            conversation_id: The conversation/thread ID
            file: File to upload
            filename: Name to save the file as

        Returns:
            Dictionary with file path and metadata

        Raises:
            ValueError: If conversation not found or file invalid
        """
        # Get thread to find execution environment
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            conversation_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Conversation not found")

        # Get execution environment folder
        env_folder = get_execution_environment_folder(
            workspace_id, thread.execution_environment
        )

        # Create user_uploaded_file directory
        upload_dir = env_folder / "user_uploaded_file"
        upload_dir.mkdir(parents=True, exist_ok=True)

        # Ensure filename is safe
        safe_filename = os.path.basename(filename)
        file_path = upload_dir / safe_filename

        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Get file info
        file_size = os.path.getsize(file_path)
        mime_type, _ = mimetypes.guess_type(safe_filename)
        mime_type = mime_type or "application/octet-stream"

        return {
            "path": f"user_uploaded_file/{safe_filename}",
            "filename": safe_filename,
            "size": file_size,
            "mime_type": mime_type,
        }

    async def list_conversation_files(
        self, workspace_id: str, conversation_id: str, path: str = ""
    ) -> list[dict]:
        """
        List files in the conversation's execution environment.

        Args:
            workspace_id: The workspace ID
            conversation_id: The conversation/thread ID
            path: Optional subdirectory path to list

        Returns:
            List of file dictionaries with name, type, path, size

        Raises:
            ValueError: If conversation not found
        """
        # Get thread to find execution environment
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            conversation_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Conversation not found")

        # Get execution environment folder
        env_folder = get_execution_environment_folder(
            workspace_id, thread.execution_environment
        )

        # Determine target directory
        if path:
            target_dir = (env_folder / path).resolve()
        else:
            target_dir = env_folder.resolve()

        # Security check: ensure path is within execution environment
        env_str = str(env_folder.resolve())
        if not str(target_dir).startswith(env_str):
            raise ValueError("Invalid path")

        if not target_dir.exists() or not target_dir.is_dir():
            return []

        # List files and directories
        items = []
        for item in target_dir.iterdir():
            rel_path = item.relative_to(env_folder)
            items.append(
                {
                    "name": item.name,
                    "type": "directory" if item.is_dir() else "file",
                    "path": str(rel_path),
                    "size": item.stat().st_size if item.is_file() else 0,
                }
            )

        return sorted(items, key=lambda x: (x["type"] != "directory", x["name"]))

    async def read_conversation_file(
        self, workspace_id: str, conversation_id: str, file_path: str
    ) -> Tuple[Path, str]:
        """
        Read a file from the conversation's execution environment for download.

        Args:
            workspace_id: The workspace ID
            conversation_id: The conversation/thread ID
            file_path: Relative path to the file

        Returns:
            Tuple of (absolute file path, filename)

        Raises:
            ValueError: If conversation not found or path invalid
            FileNotFoundError: If file doesn't exist
        """
        # Get thread to find execution environment
        thread: WorkspaceThread | None = await self.workspace_thread_store.get_thread(
            conversation_id
        )
        if not thread or thread.workspace_id != workspace_id:
            raise ValueError("Conversation not found")

        # Get execution environment folder
        env_folder = get_execution_environment_folder(
            workspace_id, thread.execution_environment
        )

        # Resolve file path
        full_path = (env_folder / file_path).resolve()

        # Security check: ensure path is within execution environment
        env_str = str(env_folder.resolve())
        if not str(full_path).startswith(env_str):
            raise ValueError("Invalid path")

        if not full_path.exists() or not full_path.is_file():
            raise FileNotFoundError(f"File {file_path} not found")

        return full_path, full_path.name
