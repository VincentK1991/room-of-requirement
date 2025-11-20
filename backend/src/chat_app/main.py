"""Main module for the Chat App."""

import uvicorn

from chat_app.app import app


def main() -> None:
    """Main entry point."""
    uvicorn.run(app, host="0.0.0.0", port=8088)


if __name__ == "__main__":
    main()
