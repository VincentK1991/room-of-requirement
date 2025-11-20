import asyncio
import os
from pathlib import Path
from chat_app.db.workspace_store import WorkspaceStore
from chat_app.db.workspace_thread_store import WorkspaceThreadStore
from chat_app.services.workspace_service import WorkspaceService
from chat_app.db.models import Workspace, WorkspaceThread, SessionMetadata
from chat_app.config.settings import settings
from motor.motor_asyncio import AsyncIOMotorClient

async def verify():
    # Connect to DB
    client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = client[settings.MONGODB_DATABASE]
    
    workspace_store = WorkspaceStore(db)
    workspace_thread_store = WorkspaceThreadStore(db)
    
    # Create workspace
    workspace = Workspace(name="Verification Workspace")
    created_workspace = await workspace_store.create_workspace(workspace)
    workspace_id = str(created_workspace.id)
    print(f"Created workspace: {workspace_id}")
    
    # Create service
    service = WorkspaceService(workspace_store, workspace_thread_store)
    
    # Start a chat to trigger folder creation
    # We can't easily mock the Claude SDK here without more setup, 
    # but we can check if the folder creation logic works if we manually trigger it 
    # or if we just check the get_execution_environment_folder function directly.
    
    # Let's just check the helper function directly to verify the path logic
    from chat_app.dependencies.workspace_folder import get_execution_environment_folder
    
    exec_env_id = "test-exec-env-uuid"
    path = get_execution_environment_folder(workspace_id, exec_env_id)
    print(f"Generated path: {path}")
    
    expected_path = Path(f"/home/vkieuvongngam/exploration/room_of_requirement-execution-environment/{workspace_id}/{exec_env_id}")
    
    if path == expected_path:
        print("SUCCESS: Path matches expected hierarchical structure")
    else:
        print(f"FAILURE: Path {path} does not match expected {expected_path}")
        
    # Verify folder creation
    if path.exists():
        print("SUCCESS: Folder was created")
    else:
        print("FAILURE: Folder was not created")
        
    # Clean up
    import shutil
    if path.exists():
        shutil.rmtree(path)
    if path.parent.exists() and not any(path.parent.iterdir()):
        path.parent.rmdir()
        
    await workspace_store.delete_workspace(workspace_id)

if __name__ == "__main__":
    asyncio.run(verify())
