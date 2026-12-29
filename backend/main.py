"""Optional read-only catalog for local development. Never part of the Pages artifact."""

import json
import os
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Path as PathParam, Query
from fastapi.middleware.cors import CORSMiddleware

DEFAULT_CATALOG = Path(__file__).resolve().parents[1] / "frontend/src/data/videos.json"


def create_app(catalog: Path = DEFAULT_CATALOG) -> FastAPI:
    app = FastAPI(title="Toby on Fitness Tech catalog")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:4321", "http://127.0.0.1:4321"],
        allow_methods=["GET"],
    )

    def read_catalog() -> list[dict]:
        try:
            data = json.loads(catalog.read_text(encoding="utf-8"))
            videos = data["videos"]
            if not isinstance(videos, list) or not all(
                isinstance(row, dict) and isinstance(row.get("id"), str) for row in videos
            ):
                raise ValueError("Invalid video rows")
            return sorted(videos, key=lambda v: v.get("publishedAt") or "", reverse=True)
        except (OSError, ValueError, KeyError, TypeError) as exc:
            raise HTTPException(503, "Build the video catalog first.") from exc

    @app.get("/videos")
    def list_videos(
        limit: Annotated[int, Query(ge=1, le=100)] = 30,
        offset: Annotated[int, Query(ge=0)] = 0,
    ):
        videos = read_catalog()
        fields = ("id", "title", "publishedAt", "thumbnail", "is_short", "is_live")
        return {
            "total": len(videos),
            "videos": [
                {field: row.get(field) for field in fields}
                for row in videos[offset : offset + limit]
            ],
        }

    @app.get("/videos/{video_id}")
    def video(video_id: Annotated[str, PathParam(pattern=r"^[a-zA-Z0-9_-]{11}$")]):
        for row in read_catalog():
            if row["id"] == video_id:
                return row
        raise HTTPException(404, "Video not found.")

    return app


app = create_app(Path(os.environ.get("VIDEOS_JSON_PATH", DEFAULT_CATALOG)))
