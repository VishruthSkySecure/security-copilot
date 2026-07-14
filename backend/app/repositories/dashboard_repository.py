from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


INCIDENT_METRIC_COLUMNS = """
    incident_guid,
    incident_number,
    incident_arm_id,
    incident_title,
    incident_url,
    subscription_id,
    resource_group_name,
    workspace_name,
    original_severity,
    current_severity,
    sentinel_status,
    classification,
    is_true_positive,
    resolution_method,
    current_stage,
    current_agent,
    targeted_application,
    first_activity_at,
    last_activity_at,
    detected_at,
    acknowledged_at,
    remediated_at,
    resolved_at,
    closed_at,
    mttd_seconds,
    mtta_seconds,
    mttr_seconds,
    is_open,
    created_at,
    updated_at
"""


class DashboardRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def fetch_incident_metrics(
        self,
        range_start: datetime,
        range_end: datetime,
    ) -> list[dict[str, Any]]:
        result = await self._session.execute(
            text(
                f"""
                SELECT {INCIDENT_METRIC_COLUMNS}
                FROM public.v_incident_metrics
                WHERE COALESCE(detected_at, created_at) >= :range_start
                  AND COALESCE(detected_at, created_at) < :range_end
                ORDER BY COALESCE(detected_at, created_at) DESC
                """
            ),
            {"range_start": range_start, "range_end": range_end},
        )
        return [dict(row) for row in result.mappings().all()]

    async def fetch_agent_executions(
        self,
        range_start: datetime,
        range_end: datetime,
    ) -> list[dict[str, Any]]:
        result = await self._session.execute(
            text(
                """
                SELECT
                    incident_guid,
                    incident_number,
                    incident_title,
                    current_severity,
                    sentinel_status,
                    workflow_run_id,
                    logic_app_run_id,
                    workflow_status,
                    execution_id,
                    agent_order,
                    agent_name,
                    agent_status,
                    ip_address,
                    targeted_application,
                    output_summary,
                    confidence_score,
                    security_copilot_execution_id,
                    error_message,
                    started_at,
                    completed_at,
                    execution_duration_seconds
                FROM public.v_agent_execution_details
                WHERE started_at >= :range_start
                  AND started_at < :range_end
                ORDER BY started_at DESC
                """
            ),
            {"range_start": range_start, "range_end": range_end},
        )
        return [dict(row) for row in result.mappings().all()]

    async def fetch_incident_page(
        self,
        range_start: datetime,
        range_end: datetime,
        limit: int,
        offset: int,
    ) -> tuple[list[dict[str, Any]], int]:
        result = await self._session.execute(
            text(
                f"""
                SELECT {INCIDENT_METRIC_COLUMNS}, COUNT(*) OVER() AS total_count
                FROM public.v_incident_metrics
                WHERE COALESCE(detected_at, created_at) >= :range_start
                  AND COALESCE(detected_at, created_at) < :range_end
                ORDER BY COALESCE(detected_at, created_at) DESC
                LIMIT :limit OFFSET :offset
                """
            ),
            {
                "range_start": range_start,
                "range_end": range_end,
                "limit": limit,
                "offset": offset,
            },
        )
        rows = [dict(row) for row in result.mappings().all()]
        total = int(rows[0]["total_count"]) if rows else 0
        for row in rows:
            row.pop("total_count", None)
        return rows, total

    async def fetch_incident(self, incident_guid: UUID) -> dict[str, Any] | None:
        result = await self._session.execute(
            text(
                f"""
                SELECT {INCIDENT_METRIC_COLUMNS}
                FROM public.v_incident_metrics
                WHERE incident_guid = :incident_guid
                """
            ),
            {"incident_guid": str(incident_guid)},
        )
        row = result.mappings().one_or_none()
        return dict(row) if row else None

    async def fetch_incident_timeline(self, incident_guid: UUID) -> list[dict[str, Any]]:
        result = await self._session.execute(
            text(
                """
                SELECT
                    event_id,
                    workflow_run_id,
                    logic_app_run_id,
                    workflow_status,
                    sequence_no,
                    event_source,
                    stage_name,
                    agent_name,
                    event_type,
                    event_status,
                    message,
                    event_details,
                    occurred_at
                FROM public.v_incident_timeline
                WHERE incident_guid = :incident_guid
                ORDER BY occurred_at ASC, sequence_no ASC
                """
            ),
            {"incident_guid": str(incident_guid)},
        )
        return [dict(row) for row in result.mappings().all()]

    async def fetch_agent_failures(self, limit: int) -> list[dict[str, Any]]:
        result = await self._session.execute(
            text(
                """
                SELECT
                    incident_guid,
                    incident_number,
                    incident_title,
                    workflow_run_id,
                    execution_id,
                    agent_name,
                    ip_address,
                    targeted_application,
                    error_message,
                    started_at,
                    completed_at
                FROM public.v_agent_execution_details
                WHERE UPPER(agent_status) = 'FAILED'
                ORDER BY started_at DESC
                LIMIT :limit
                """
            ),
            {"limit": limit},
        )
        return [dict(row) for row in result.mappings().all()]
