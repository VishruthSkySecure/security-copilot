from __future__ import annotations

from datetime import datetime, timedelta
from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


def to_camel(value: str) -> str:
    head, *tail = value.split("_")
    return head + "".join(part.capitalize() for part in tail)


class ApiModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class TimeRange(str, Enum):
    ONE_HOUR = "1h"
    TWENTY_FOUR_HOURS = "24h"
    SEVEN_DAYS = "7d"
    THIRTY_DAYS = "30d"

    @property
    def duration(self) -> timedelta:
        durations = {
            TimeRange.ONE_HOUR: timedelta(hours=1),
            TimeRange.TWENTY_FOUR_HOURS: timedelta(hours=24),
            TimeRange.SEVEN_DAYS: timedelta(days=7),
            TimeRange.THIRTY_DAYS: timedelta(days=30),
        }
        return durations[self]


Severity = Literal["High", "Medium", "Low", "Informational"]
MetricTone = Literal["blue", "red", "amber", "green", "purple"]


class KpiMetric(ApiModel):
    key: str
    label: str
    value: int | float | None
    display_value: str | None = None
    change_percent: float = 0
    change_direction: Literal["up", "down"] = "up"
    change_is_positive: bool = False
    tone: MetricTone


class IncidentTrendPoint(ApiModel):
    time: str
    total: int = 0
    high: int = 0
    medium: int = 0
    low: int = 0


class DistributionItem(ApiModel):
    name: str
    value: int
    color: str


class RankedItem(ApiModel):
    name: str
    count: int
    risk_score: float | None = None


class TechnologyItem(RankedItem):
    percentage: float


class DashboardIncident(ApiModel):
    id: str
    incident_id: str
    title: str
    severity: Severity
    technology: str | None = None
    status: str | None = None
    investigation_stage: str | None = None
    agent_confidence: float | None = Field(default=None, ge=0, le=100)
    owner: str | None = None
    service_now_ticket: str | None = None
    age: str


class InvestigationTrendPoint(ApiModel):
    time: str
    received: int = 0
    completed: int = 0
    backlog: int = 0


class TimingTrendPoint(ApiModel):
    time: str
    mtta_minutes: float | None = None
    mttr_hours: float | None = None


class StageSeverityItem(ApiModel):
    stage: str
    high: int = 0
    medium: int = 0
    low: int = 0
    informational: int = 0


class DashboardData(ApiModel):
    last_updated_at: datetime
    kpis: list[KpiMetric]
    incidents_over_time: list[IncidentTrendPoint]
    severity_distribution: list[DistributionItem]
    classification_distribution: list[DistributionItem]
    investigation_stages: list[DistributionItem]
    investigation_trend: list[InvestigationTrendPoint]
    timing_trend: list[TimingTrendPoint]
    confidence_distribution: list[DistributionItem]
    stage_by_severity: list[StageSeverityItem]
    technologies: list[TechnologyItem]
    top_users: list[RankedItem]
    top_ip_addresses: list[RankedItem]
    top_applications: list[RankedItem]
    incidents: list[DashboardIncident]
