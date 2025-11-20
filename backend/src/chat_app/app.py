import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from chat_app.config.settings import db_config
from chat_app.db.workspace_store import WorkspaceStore
from chat_app.db.workspace_thread_store import WorkspaceThreadStore
from chat_app.routes.workspace_routes import (
    init_file_service,
    init_workspace_store,
    init_workspace_thread_store,
)
from chat_app.routes.workspace_routes import router as workspace_router
from chat_app.services.file_service import FileService


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifecycle."""
    # Startup
    print("Starting Chat App API...")

    # Initialize MongoDB workspace store
    workspace_store = WorkspaceStore(
        mongodb_uri=db_config.uri, database_name=db_config.database
    )
    await workspace_store.create_indexes()
    print("MongoDB workspace store initialized")

    # Initialize MongoDB workspace thread store
    workspace_thread_store = WorkspaceThreadStore(
        mongodb_uri=db_config.uri, database_name=db_config.database
    )
    await workspace_thread_store.create_indexes()
    print("MongoDB workspace thread store initialized")

    # Initialize workspace store singletons
    init_workspace_store(workspace_store)
    init_workspace_thread_store(workspace_thread_store)

    # Initialize file service
    file_service = FileService(workspace_thread_store)
    init_file_service(file_service)
    print("File service initialized")

    yield

    # Shutdown
    print("Shutting down Chat App API...")
    await workspace_store.close()
    await workspace_thread_store.close()
    print("MongoDB connection closed")


# Create FastAPI application
app = FastAPI(
    title="Chat App API",
    description="Room of Requirement Chat Backend",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS
# Get allowed origins from environment variable, with defaults for development
cors_origins_env = os.getenv("CORS_ORIGINS", "")
if cors_origins_env:
    # Split comma-separated list and strip whitespace
    allow_origins = [
        origin.strip() for origin in cors_origins_env.split(",") if origin.strip()
    ]
else:
    # Default development origins
    allow_origins = [
        "http://localhost:3000",
        "http://localhost:5173",  # Vite default port
        "http://localhost:5174",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(workspace_router)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Chat App API",
        "version": "1.0.0",
        "workspaces_api": "/api/workspaces",
    }
