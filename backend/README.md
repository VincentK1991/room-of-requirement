# Room of Requirement - Backend

FastAPI backend for the Room of Requirement chat application with Claude Agent SDK integration.

## Setup

1. **Install dependencies:**
   ```bash
   uv sync
   ```

2. **Set up environment variables:**
   
   The backend requires the `ANTHROPIC_API_KEY` environment variable to be set. You can either:
   
   **Option A: Add to your shell profile (recommended)**
   ```bash
   # Add to ~/.zshrc or ~/.bashrc
   export ANTHROPIC_API_KEY="sk-ant-your-key-here"
   ```
   
   **Option B: Create a .env file**
   ```bash
   cp .env.example .env
   # Edit .env and add your ANTHROPIC_API_KEY
   ```

3. **Ensure MongoDB is running:**
   ```bash
   # MongoDB should be accessible at mongodb://user:test1234@localhost:27017/
   ```

## Running

**Important:** The backend must be run with a shell that has the `ANTHROPIC_API_KEY` environment variable loaded.

```bash
# If using zsh with API key in ~/.zshrc:
zsh -c "source ~/.zshrc && uv run uvicorn chat_app.app:app --host 0.0.0.0 --port 8088"

# Or if using bash with API key in ~/.bashrc:
bash -c "source ~/.bashrc && uv run uvicorn chat_app.app:app --host 0.0.0.0 --port 8088"
```

The API will be available at `http://localhost:8088`.
