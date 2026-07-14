from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from app.schemas.dashboard import ApiModel, DashboardIncident


class IncidentListResponse(ApiModel):
    items: list[DashboardIncident]
    total: int
    limit: int
    offset: int


class IncidentDetail(ApiModel):
    incident_guid: UUID
    incident_number: str | int | None = None
    incident_arm_id: str | None = None
    incident_title: str
    incident_url: str | None = None
    subscription_id: str | None = None
    resource_group_name: str | None = None
    workspace_name: str | None = None
    original_severity: str | None = None
    current_severity: str | None = None
    sentinel_status: str | None = None
    classification: str | None = None
    is_true_positive: bool | None = None
    resolution_method: str | None = None
    current_stage: str | None = None
    current_agent: str | None = None
    targeted_application: str | None = None
    first_activity_at: datetime | None = None
    last_activity_at: datetime | None = None
    detected_at: datetime | None = None
    acknowledged_at: datetime | None = None
    remediated_at: datetime | None = None
    resolved_at: datetime | None = None
    closed_at: datetime | None = None
    mttd_seconds: float | None = None
    mtta_seconds: float | None = None
    mttr_seconds: float | None = None
    is_open: bool
    created_at: datetime
    updated_at: datetime


class TimelineEvent(ApiModel):
    event_id: UUID
    workflow_run_id: UUID
    logic_app_run_id: str | None = None
    workflow_status: str | None = None
    sequence_no: int
    event_source: str
    stage_name: str
    agent_name: str | None = None
    event_type: str
    event_status: str
    message: str | None = None
    event_details: dict[str, Any] | None = None
    occurred_at: datetime


class AgentFailure(ApiModel):
    incident_guid: UUID
    incident_number: str | int | None = None
    incident_title: str
    workflow_run_id: UUID
    execution_id: UUID
    agent_name: str
    ip_address: str | None = None
    targeted_application: str | None = None
    error_message: str | None = None
    started_at: datetime
    completed_at: datetime | None = None
