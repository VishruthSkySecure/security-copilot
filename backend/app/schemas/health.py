from __future__ import annotations

from app.schemas.dashboard import ApiModel


class HealthResponse(ApiModel):
    status: str
    database: str
    database_location: str
