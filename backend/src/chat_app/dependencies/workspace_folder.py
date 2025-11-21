"""Helper functions for workspace thread folder management."""

from pathlib import Path


def get_execution_environment_folder(
    workspace_id: str, execution_environment: str
) -> Path:
    """
    Get the persistent working directory for a workspace thread execution environment.

    Creates a permanent folder that persists across requests.
    This allows the Claude SDK to maintain session continuity via JSONL files.

    The execution_environment UUID is independent of the Claude session ID,
    avoiding folder path mismatches during thread resumption.

    Args:
        workspace_id: The workspace ID
        execution_environment: UUID for the execution environment

    Returns:
        Path to the execution environment's working directory

    Structure:
        /home/vkieuvongngam/exploration/room_of_requirement-execution-environment/
        └── {workspace_id}/
            └── {execution_environment}/
                └── (agent working files and JSONL)
    """
    # Base directory for all execution environments
    base_dir = Path(
        "/home/vkieuvongngam/exploration/room_of_requirement-execution-environment"
    )

    # Workspace directory
    workspace_dir = base_dir / workspace_id

    # Execution environment directory
    env_dir = workspace_dir / execution_environment

    # Create directory if it doesn't exist
    env_dir.mkdir(parents=True, exist_ok=True)
    env_dir.chmod(0o755)

    return env_dir


def get_workspace_folder(workspace_id: str) -> Path:
    """
    Get the root folder for a workspace.

    This is where project-level settings like .claude/skills are stored.

    Args:
        workspace_id: The workspace ID

    Returns:
        Path to the workspace root directory
    """
    # Base directory for all execution environments
    base_dir = Path(
        "/home/vkieuvongngam/exploration/room_of_requirement-execution-environment"
    )

    # Workspace directory
    workspace_dir = base_dir / workspace_id

    # Create directory if it doesn't exist
    workspace_dir.mkdir(parents=True, exist_ok=True)
    workspace_dir.chmod(0o755)

    return workspace_dir


def cleanup_execution_environment_folder(
    workspace_id: str, execution_environment: str
) -> bool:
    """
    Clean up an execution environment's working directory.

    Call this when deleting a thread to remove its files.
    Also removes the workspace folder if it becomes empty.

    Args:
        workspace_id: The workspace ID
        execution_environment: UUID for the execution environment

    Returns:
        True if folder was deleted, False if it didn't exist
    """
    import shutil

    base_dir = Path(
        "/home/vkieuvongngam/exploration/room_of_requirement-execution-environment"
    )
    workspace_dir = base_dir / workspace_id
    env_dir = workspace_dir / execution_environment

    deleted = False
    if env_dir.exists():
        shutil.rmtree(env_dir)
        deleted = True

    # Clean up workspace folder if empty
    if workspace_dir.exists() and not any(workspace_dir.iterdir()):
        workspace_dir.rmdir()

    return deleted
