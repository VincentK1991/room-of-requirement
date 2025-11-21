#! /bin/bash

uv run uvicorn chat_app.app:app --host 0.0.0.0 --port 8088 --reload
