from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.engine import URL


REPOSITORY_ROOT = Path(__file__).resolve().parents[3]
BACKEND_ROOT = REPOSITORY_ROOT / "backend"


def _load_environment() -> None:
    load_dotenv(REPOSITORY_ROOT / ".env", override=False)
    load_dotenv(BACKEND_ROOT / ".env", override=False)


def _required(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


@dataclass(frozen=True, slots=True)
class Settings:
    app_name: str
    app_environment: str
    app_host: str
    app_port: int
    frontend_origins: tuple[str, ...]
    database_url: URL
    database_ssl_mode: str
    database_location: str


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    _load_environment()

    host = _required("PGHOST")
    port = int(os.getenv("PGPORT", "5432"))
    database = _required("PGDATABASE")
    username = _required("PGUSER")
    password = _required("PGPASSWORD")

    ssl_mode = os.getenv("PGSSLMODE", "require").strip().lower()

    database_url = URL.create(
        drivername="postgresql+asyncpg",
        username=username,
        password=password,
        host=host,
        port=port,
        database=database,
    )

    raw_origins = os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    )
    origins = tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())

    return Settings(
        app_name=os.getenv("BACKEND_APP_NAME", "Bajaj SOC Dashboard API"),
        app_environment=os.getenv("APP_ENVIRONMENT", "development"),
        app_host=os.getenv("BACKEND_HOST", "127.0.0.1"),
        app_port=int(os.getenv("BACKEND_PORT", "8000")),
        frontend_origins=origins,
        database_url=database_url,
        database_ssl_mode=ssl_mode,
        database_location=f"{host}:{port}/{database}",
    )
