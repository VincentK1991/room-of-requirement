# Room of Requirement

A full-stack chat application integrating the Claude Agent SDK. This project consists of a FastAPI backend and a React frontend.

## Project Structure

- **backend/**: Python FastAPI application handling chat logic and Claude Agent integration.
- **frontend/**: React application (Vite + TypeScript) providing the user interface.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Python**: Version 3.12 or higher.
- **Node.js**: Latest LTS version recommended.
- **MongoDB**: A running MongoDB instance.
- **Anthropic API Key**: Required for the backend to communicate with Claude.

## Getting Started

### Backend Setup

1.  **Navigate to the backend directory:**
    ```bash
    cd backend
    ```

2.  **Install dependencies:**
    ```bash
    uv sync
    ```

3.  **Configure Environment Variables:**
    You need to set the `ANTHROPIC_API_KEY`.
    
    *Option A: Export in shell*
    ```bash
    export ANTHROPIC_API_KEY="your-api-key-here"
    ```
    
    *Option B: Create a `.env` file*
    ```bash
    cp .env.example .env
    # Edit .env and add your ANTHROPIC_API_KEY
    ```

4.  **Run the Backend:**
    ```bash
    # Ensure your shell has the API key loaded
    uv run uvicorn chat_app.app:app --host 0.0.0.0 --port 8088
    ```
    The backend will be available at `http://localhost:8088`.

### Frontend Setup

1.  **Navigate to the frontend directory:**
    ```bash
    cd frontend
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the Development Server:**
    ```bash
    npm run dev
    ```
    The frontend will be available at the URL shown in the terminal (usually `http://localhost:5173`).

## Features

- Real-time chat interface.
- Integration with Claude Agent SDK.
- Markdown support in chat messages.
- Syntax highlighting for code blocks.
