from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from app.repositories.dashboard_repository import DashboardRepository
from app.schemas.dashboard import TimeRange
from app.schemas.incident import (
    AgentFailure,
    IncidentDetail,
    IncidentListResponse,
    TimelineEvent,
)
from app.services.dashboard_service import DashboardService


class IncidentService:
    def __init__(self, repository: DashboardRepository) -> None:
        self._repository = repository

    async def list_incidents(
        self,
        time_range: TimeRange,
        limit: int,
        offset: int,
    ) -> IncidentListResponse:
        now = datetime.now(timezone.utc)
        range_start = now - time_range.duration
        incidents, total = await self._repository.fetch_incident_page(
            range_start,
            now,
            limit,
            offset,
        )
        executions = await self._repository.fetch_agent_executions(range_start, now)
        feed = DashboardService(self._repository).build_incident_feed(
            incidents,
            executions,
            now,
            limit=limit,
        )
        return IncidentListResponse(
            items=feed,
            total=total,
            limit=limit,
            offset=offset,
        )

    async def get_incident(self, incident_guid: UUID) -> IncidentDetail | None:
        row = await self._repository.fetch_incident(incident_guid)
        return IncidentDetail.model_validate(row) if row else None

    async def get_timeline(self, incident_guid: UUID) -> list[TimelineEvent]:
        rows = await self._repository.fetch_incident_timeline(incident_guid)
        return [TimelineEvent.model_validate(row) for row in rows]

    async def get_agent_failures(self, limit: int) -> list[AgentFailure]:
        rows = await self._repository.fetch_agent_failures(limit)
        return [AgentFailure.model_validate(row) for row in rows]
