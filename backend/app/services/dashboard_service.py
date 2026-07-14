from __future__ import annotations

import json
import math
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Iterable

from app.repositories.dashboard_repository import DashboardRepository
from app.schemas.dashboard import (
    DashboardData,
    DashboardIncident,
    DistributionItem,
    IncidentTrendPoint,
    InvestigationTrendPoint,
    KpiMetric,
    RankedItem,
    StageSeverityItem,
    TimingTrendPoint,
    TimeRange,
)


SEVERITY_COLORS = {
    "High": "#ef4444",
    "Medium": "#f59e0b",
    "Low": "#22a35a",
    "Informational": "#94a3b8",
}

CLASSIFICATION_COLORS = {
    "True Positive": "#22a35a",
    "False Positive": "#ef4444",
    "Unclassified": "#94a3b8",
}

CONFIDENCE_COLORS = {
    "90% - 100%": "#22a35a",
    "70% - 89%": "#2563eb",
    "50% - 69%": "#f59e0b",
    "Below 50%": "#ef4444",
}

STAGE_COLORS = (
    "#7c3aed",
    "#2563eb",
    "#b943c8",
    "#f97316",
    "#f59e0b",
    "#22a35a",
)


def _number(value: Any) -> float | None:
    if value is None:
        return None
    if isinstance(value, Decimal):
        return float(value)
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _average(values: Iterable[Any]) -> float | None:
    numbers = [number for value in values if (number := _number(value)) is not None]
    return sum(numbers) / len(numbers) if numbers else None


def _normalize_severity(value: Any) -> str:
    normalized = str(value or "Informational").strip().lower()
    return {
        "high": "High",
        "medium": "Medium",
        "low": "Low",
        "informational": "Informational",
        "information": "Informational",
    }.get(normalized, "Informational")


def _incident_time(row: dict[str, Any]) -> datetime:
    value = row.get("detected_at") or row.get("created_at")
    if isinstance(value, datetime):
        return value
    return datetime.now(timezone.utc)


def _format_duration(seconds: float | None) -> str:
    if seconds is None:
        return "N/A"
    total_seconds = max(0, round(seconds))
    hours, remainder = divmod(total_seconds, 3600)
    minutes, remaining_seconds = divmod(remainder, 60)
    if hours:
        return f"{hours}h {minutes}m"
    if minutes:
        return f"{minutes}m {remaining_seconds}s"
    return f"{remaining_seconds}s"


def _format_age(value: datetime, now: datetime) -> str:
    elapsed = max(timedelta(), now - value)
    seconds = int(elapsed.total_seconds())
    if seconds < 60:
        return "just now"
    if seconds < 3600:
        return f"{seconds // 60}m ago"
    if seconds < 86400:
        return f"{seconds // 3600}h ago"
    return f"{seconds // 86400}d ago"


def _percentage_change(current: float, previous: float) -> tuple[float, str]:
    direction = "up" if current >= previous else "down"
    if previous == 0:
        return (100.0 if current else 0.0), direction
    return round(abs((current - previous) / previous) * 100, 1), direction


def _parse_output_summary(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        return value
    if not isinstance(value, str) or not value.strip():
        return {}
    try:
        parsed = json.loads(value)
    except (TypeError, ValueError, json.JSONDecodeError):
        return {}
    return parsed if isinstance(parsed, dict) else {}


def _effective_agent_status(row: dict[str, Any]) -> str:
    summary = _parse_output_summary(row.get("output_summary"))
    return str(summary.get("Status") or row.get("agent_status") or "UNKNOWN").strip().upper()


def _agent_error(row: dict[str, Any]) -> Any:
    summary = _parse_output_summary(row.get("output_summary"))
    return summary.get("Error") or row.get("error_message")


def _copilot_execution_id(row: dict[str, Any]) -> str:
    summary = _parse_output_summary(row.get("output_summary"))
    return str(
        summary.get("ExecutionId")
        or row.get("security_copilot_execution_id")
        or row.get("execution_id")
        or ""
    )


def _summary_input(row: dict[str, Any], field: str) -> Any:
    summary = _parse_output_summary(row.get("output_summary"))
    fetch_inputs = summary.get("FetchSkillInputs")
    process_inputs = summary.get("ProcessSkillInputs")
    if not isinstance(fetch_inputs, dict):
        fetch_inputs = {}
    if not isinstance(process_inputs, dict):
        process_inputs = {}
    return fetch_inputs.get(field) or process_inputs.get(field)


class DashboardService:
    def __init__(self, repository: DashboardRepository) -> None:
        self._repository = repository

    async def get_dashboard(self, time_range: TimeRange) -> DashboardData:
        now = datetime.now(timezone.utc)
        current_start = now - time_range.duration
        previous_start = current_start - time_range.duration

        incidents = await self._repository.fetch_incident_metrics(previous_start, now)
        executions = await self._repository.fetch_agent_executions(previous_start, now)

        current_incidents = [row for row in incidents if _incident_time(row) >= current_start]
        previous_incidents = [row for row in incidents if _incident_time(row) < current_start]
        current_executions = [
            row for row in executions if row.get("started_at") and row["started_at"] >= current_start
        ]
        previous_executions = [
            row for row in executions if row.get("started_at") and row["started_at"] < current_start
        ]

        return self.build_dashboard(
            current_incidents=current_incidents,
            previous_incidents=previous_incidents,
            current_executions=current_executions,
            previous_executions=previous_executions,
            range_start=current_start,
            range_end=now,
        )

    def build_dashboard(
        self,
        *,
        current_incidents: list[dict[str, Any]],
        previous_incidents: list[dict[str, Any]],
        current_executions: list[dict[str, Any]],
        previous_executions: list[dict[str, Any]],
        range_start: datetime,
        range_end: datetime,
    ) -> DashboardData:
        return DashboardData(
            last_updated_at=range_end,
            kpis=self._build_kpis(
                current_incidents,
                previous_incidents,
                current_executions,
                previous_executions,
            ),
            incidents_over_time=self._build_incident_trend(
                current_incidents,
                range_start,
                range_end,
            ),
            severity_distribution=self._build_severity_distribution(current_incidents),
            classification_distribution=self._build_classification_distribution(current_incidents),
            investigation_stages=self._build_stage_distribution(current_incidents),
            investigation_trend=self._build_investigation_trend(
                current_incidents,
                range_start,
                range_end,
            ),
            timing_trend=self._build_timing_trend(
                current_incidents,
                range_start,
                range_end,
            ),
            confidence_distribution=self._build_confidence_distribution(current_executions),
            stage_by_severity=self._build_stage_by_severity(current_incidents),
            technologies=[],
            top_users=[],
            top_ip_addresses=self._build_top_ips(current_executions),
            top_applications=self._build_top_applications(
                current_incidents,
                current_executions,
            ),
            incidents=self.build_incident_feed(
                current_incidents,
                current_executions,
                range_end,
                limit=10,
            ),
        )

    def _snapshot(
        self,
        incidents: list[dict[str, Any]],
        executions: list[dict[str, Any]],
    ) -> dict[str, float | None]:
        successful = [
            row
            for row in executions
            if _effective_agent_status(row) in {"SUCCEEDED", "COMPLETED"}
        ]
        pending = [
            row
            for row in executions
            if _effective_agent_status(row) in {"PENDING", "STARTED", "RUNNING"}
        ]
        failed = [
            row
            for row in executions
            if _effective_agent_status(row) in {"FAILED", "ERROR", "CANCELLED"}
            or _agent_error(row)
        ]
        submitted_execution_ids = {
            execution_id
            for row in executions
            if (execution_id := _copilot_execution_id(row))
        }
        analyzed_incidents = {str(row["incident_guid"]) for row in successful if row.get("incident_guid")}

        def resolution_count(*terms: str) -> int:
            return sum(
                any(term in str(row.get("resolution_method") or "").strip().lower() for term in terms)
                for row in incidents
                if not bool(row.get("is_open"))
            )

        def awaiting_confirmation(row: dict[str, Any]) -> bool:
            stage = str(row.get("current_stage") or "").strip().lower()
            return "confirm" in stage or "pending review" in stage

        return {
            "total": float(len(incidents)),
            "open": float(sum(bool(row.get("is_open")) for row in incidents)),
            "closed": float(sum(not bool(row.get("is_open")) for row in incidents)),
            "in_progress": float(
                sum(str(row.get("sentinel_status", "")).strip().lower() == "active" for row in incidents)
            ),
            "high": float(sum(_normalize_severity(row.get("current_severity")) == "High" for row in incidents)),
            "medium": float(sum(_normalize_severity(row.get("current_severity")) == "Medium" for row in incidents)),
            "low": float(sum(_normalize_severity(row.get("current_severity")) == "Low" for row in incidents)),
            "automated": float(resolution_count("automat", "copilot")),
            "analyst_resolved": float(resolution_count("analyst", "manual")),
            "awaiting_confirmation": float(sum(awaiting_confirmation(row) for row in incidents)),
            "copilot": float(len(analyzed_incidents)),
            "copilot_submitted": float(len(submitted_execution_ids)),
            "pending_agents": float(len(pending)),
            "mtta": _average(row.get("mtta_seconds") for row in incidents),
            "mttr": _average(row.get("mttr_seconds") for row in incidents),
            "confidence": _average(row.get("confidence_score") for row in successful),
            "failures": float(len(failed)),
        }

    def _build_kpis(
        self,
        current_incidents: list[dict[str, Any]],
        previous_incidents: list[dict[str, Any]],
        current_executions: list[dict[str, Any]],
        previous_executions: list[dict[str, Any]],
    ) -> list[KpiMetric]:
        current = self._snapshot(current_incidents, current_executions)
        previous = self._snapshot(previous_incidents, previous_executions)

        definitions = (
            ("total-incidents", "Total Incidents", "total", "blue", False, None),
            ("open-incidents", "Open Incidents", "open", "amber", False, None),
            ("copilot-analyzed", "Analyzed by Security Copilot", "copilot", "blue", True, None),
            ("in-progress", "In Progress", "in_progress", "blue", False, None),
            ("closed-incidents", "Closed Incidents", "closed", "purple", True, None),
            ("high-severity", "High Severity", "high", "red", False, None),
            ("medium-severity", "Medium Severity", "medium", "amber", False, None),
            ("low-severity", "Low Severity", "low", "green", True, None),
            ("automatically-resolved", "Automatically Resolved", "automated", "green", True, None),
            ("analyst-resolved", "Resolved by Analyst", "analyst_resolved", "green", True, None),
            ("awaiting-confirmation", "Awaiting Human Confirmation", "awaiting_confirmation", "purple", False, None),
            ("copilot-submitted", "Copilot Executions Submitted", "copilot_submitted", "green", True, None),
            ("pending-agent-executions", "Pending Agent Executions", "pending_agents", "purple", False, None),
            ("mtta", "MTTA", "mtta", "green", False, _format_duration),
            ("mttr", "MTTR", "mttr", "blue", False, _format_duration),
            ("agent-confidence", "Agent Confidence", "confidence", "blue", True, lambda value: f"{value:.0f}%"),
            ("agent-failures", "Agent Execution Failures", "failures", "red", False, None),
        )

        metrics: list[KpiMetric] = []
        for key, label, field, tone, increase_is_positive, formatter in definitions:
            current_value = current[field]
            previous_value = previous[field]
            comparable_current = current_value or 0.0
            comparable_previous = previous_value or 0.0
            change_percent, direction = _percentage_change(comparable_current, comparable_previous)
            direction_is_positive = comparable_current == comparable_previous or (
                direction == "up" if increase_is_positive else direction == "down"
            )
            display_value = formatter(current_value) if formatter and current_value is not None else (
                "N/A" if formatter else None
            )
            value: int | float | None = None
            if current_value is not None:
                value = round(current_value, 1) if field in {"mtta", "mttr", "confidence"} else int(current_value)
            metrics.append(
                KpiMetric(
                    key=key,
                    label=label,
                    value=value,
                    display_value=display_value,
                    change_percent=change_percent,
                    change_direction=direction,
                    change_is_positive=direction_is_positive,
                    tone=tone,
                )
            )
        return metrics

    def _build_incident_trend(
        self,
        incidents: list[dict[str, Any]],
        range_start: datetime,
        range_end: datetime,
    ) -> list[IncidentTrendPoint]:
        duration = range_end - range_start
        bucket_size = timedelta(minutes=10) if duration <= timedelta(hours=1) else (
            timedelta(hours=3) if duration <= timedelta(days=1) else timedelta(days=1)
        )
        bucket_count = max(1, math.ceil(duration / bucket_size))
        buckets = [
            {"total": 0, "high": 0, "medium": 0, "low": 0}
            for _ in range(bucket_count)
        ]

        bucket_seconds = bucket_size.total_seconds()
        for incident in incidents:
            index = int((_incident_time(incident) - range_start).total_seconds() // bucket_seconds)
            if not 0 <= index < bucket_count:
                continue
            severity = _normalize_severity(incident.get("current_severity")).lower()
            buckets[index]["total"] += 1
            if severity in {"high", "medium", "low"}:
                buckets[index][severity] += 1

        points: list[IncidentTrendPoint] = []
        for index, counts in enumerate(buckets):
            bucket_time = range_start + index * bucket_size
            label = bucket_time.strftime("%H:%M") if duration <= timedelta(days=1) else bucket_time.strftime("%d %b")
            points.append(IncidentTrendPoint(time=label, **counts))
        return points

    def _build_severity_distribution(
        self,
        incidents: list[dict[str, Any]],
    ) -> list[DistributionItem]:
        counts = Counter(_normalize_severity(row.get("current_severity")) for row in incidents)
        return [
            DistributionItem(name=name, value=counts[name], color=color)
            for name, color in SEVERITY_COLORS.items()
        ]

    def _build_classification_distribution(
        self,
        incidents: list[dict[str, Any]],
    ) -> list[DistributionItem]:
        counts: Counter[str] = Counter()
        for row in incidents:
            if row.get("is_true_positive") is True:
                counts["True Positive"] += 1
            elif row.get("is_true_positive") is False:
                counts["False Positive"] += 1
            else:
                counts["Unclassified"] += 1
        return [
            DistributionItem(name=name, value=counts[name], color=color)
            for name, color in CLASSIFICATION_COLORS.items()
        ]

    def _build_stage_distribution(
        self,
        incidents: list[dict[str, Any]],
    ) -> list[DistributionItem]:
        counts = Counter(str(row.get("current_stage") or "Not Started") for row in incidents)
        return [
            DistributionItem(
                name=name,
                value=value,
                color=STAGE_COLORS[index % len(STAGE_COLORS)],
            )
            for index, (name, value) in enumerate(counts.most_common())
        ]

    def _bucket_settings(
        self,
        range_start: datetime,
        range_end: datetime,
    ) -> tuple[timedelta, int]:
        duration = range_end - range_start
        bucket_size = timedelta(minutes=10) if duration <= timedelta(hours=1) else (
            timedelta(hours=3) if duration <= timedelta(days=1) else timedelta(days=1)
        )
        return bucket_size, max(1, math.ceil(duration / bucket_size))

    def _bucket_label(self, value: datetime, duration: timedelta) -> str:
        return value.strftime("%H:%M") if duration <= timedelta(days=1) else value.strftime("%d %b")

    def _build_investigation_trend(
        self,
        incidents: list[dict[str, Any]],
        range_start: datetime,
        range_end: datetime,
    ) -> list[InvestigationTrendPoint]:
        duration = range_end - range_start
        bucket_size, bucket_count = self._bucket_settings(range_start, range_end)
        buckets = [{"received": 0, "completed": 0} for _ in range(bucket_count)]
        bucket_seconds = bucket_size.total_seconds()

        for incident in incidents:
            received_index = int((_incident_time(incident) - range_start).total_seconds() // bucket_seconds)
            if 0 <= received_index < bucket_count:
                buckets[received_index]["received"] += 1
            completed_at = incident.get("closed_at") or incident.get("resolved_at")
            if isinstance(completed_at, datetime):
                completed_index = int((completed_at - range_start).total_seconds() // bucket_seconds)
                if 0 <= completed_index < bucket_count:
                    buckets[completed_index]["completed"] += 1

        backlog = 0
        points: list[InvestigationTrendPoint] = []
        for index, counts in enumerate(buckets):
            backlog = max(0, backlog + counts["received"] - counts["completed"])
            bucket_time = range_start + index * bucket_size
            points.append(
                InvestigationTrendPoint(
                    time=self._bucket_label(bucket_time, duration),
                    received=counts["received"],
                    completed=counts["completed"],
                    backlog=backlog,
                )
            )
        return points

    def _build_timing_trend(
        self,
        incidents: list[dict[str, Any]],
        range_start: datetime,
        range_end: datetime,
    ) -> list[TimingTrendPoint]:
        duration = range_end - range_start
        bucket_size, bucket_count = self._bucket_settings(range_start, range_end)
        buckets: list[dict[str, list[Any]]] = [
            {"mtta": [], "mttr": []} for _ in range(bucket_count)
        ]
        bucket_seconds = bucket_size.total_seconds()
        for incident in incidents:
            index = int((_incident_time(incident) - range_start).total_seconds() // bucket_seconds)
            if not 0 <= index < bucket_count:
                continue
            buckets[index]["mtta"].append(incident.get("mtta_seconds"))
            buckets[index]["mttr"].append(incident.get("mttr_seconds"))

        points: list[TimingTrendPoint] = []
        for index, values in enumerate(buckets):
            mtta = _average(values["mtta"])
            mttr = _average(values["mttr"])
            bucket_time = range_start + index * bucket_size
            points.append(
                TimingTrendPoint(
                    time=self._bucket_label(bucket_time, duration),
                    mtta_minutes=round(mtta / 60, 1) if mtta is not None else None,
                    mttr_hours=round(mttr / 3600, 1) if mttr is not None else None,
                )
            )
        return points

    def _build_confidence_distribution(
        self,
        executions: list[dict[str, Any]],
    ) -> list[DistributionItem]:
        counts = Counter({name: 0 for name in CONFIDENCE_COLORS})
        for row in executions:
            confidence = _number(row.get("confidence_score"))
            if confidence is None:
                continue
            if confidence >= 90:
                counts["90% - 100%"] += 1
            elif confidence >= 70:
                counts["70% - 89%"] += 1
            elif confidence >= 50:
                counts["50% - 69%"] += 1
            else:
                counts["Below 50%"] += 1
        return [
            DistributionItem(name=name, value=counts[name], color=color)
            for name, color in CONFIDENCE_COLORS.items()
        ]

    def _build_stage_by_severity(
        self,
        incidents: list[dict[str, Any]],
    ) -> list[StageSeverityItem]:
        counts: dict[str, Counter[str]] = defaultdict(Counter)
        for row in incidents:
            stage = str(row.get("current_stage") or "Not Started")
            counts[stage][_normalize_severity(row.get("current_severity"))] += 1
        return [
            StageSeverityItem(
                stage=stage,
                high=severity_counts["High"],
                medium=severity_counts["Medium"],
                low=severity_counts["Low"],
                informational=severity_counts["Informational"],
            )
            for stage, severity_counts in sorted(
                counts.items(),
                key=lambda item: (-sum(item[1].values()), item[0].lower()),
            )
        ]

    def _build_top_ips(self, executions: list[dict[str, Any]]) -> list[RankedItem]:
        counts = Counter(
            str(ip_address)
            for row in executions
            if (ip_address := row.get("ip_address") or _summary_input(row, "IPAddress"))
        )
        return [RankedItem(name=name, count=count) for name, count in counts.most_common(5)]

    def _build_top_applications(
        self,
        incidents: list[dict[str, Any]],
        executions: list[dict[str, Any]],
    ) -> list[RankedItem]:
        incident_apps: dict[str, set[str]] = defaultdict(set)
        for row in incidents:
            application = row.get("targeted_application")
            incident_guid = row.get("incident_guid")
            if application and incident_guid:
                incident_apps[str(application)].add(str(incident_guid))
        for row in executions:
            application = row.get("targeted_application") or _summary_input(
                row,
                "TargetedApplication",
            )
            incident_guid = row.get("incident_guid")
            if application and incident_guid:
                incident_apps[str(application)].add(str(incident_guid))

        ranked = sorted(
            ((name, len(incident_ids)) for name, incident_ids in incident_apps.items()),
            key=lambda item: (-item[1], item[0].lower()),
        )
        return [RankedItem(name=name, count=count) for name, count in ranked[:5]]

    def build_incident_feed(
        self,
        incidents: list[dict[str, Any]],
        executions: list[dict[str, Any]],
        now: datetime,
        *,
        limit: int,
    ) -> list[DashboardIncident]:
        latest_execution: dict[str, dict[str, Any]] = {}
        latest_confidence: dict[str, float] = {}
        for execution in sorted(
            executions,
            key=lambda row: row.get("started_at") or datetime.min.replace(tzinfo=timezone.utc),
            reverse=True,
        ):
            incident_guid = str(execution.get("incident_guid") or "")
            if incident_guid and incident_guid not in latest_execution:
                latest_execution[incident_guid] = execution
            confidence = _number(execution.get("confidence_score"))
            if incident_guid and confidence is not None and incident_guid not in latest_confidence:
                latest_confidence[incident_guid] = confidence

        feed: list[DashboardIncident] = []
        for row in sorted(incidents, key=_incident_time, reverse=True)[:limit]:
            incident_guid = str(row.get("incident_guid") or "")
            execution = latest_execution.get(incident_guid, {})
            sentinel_status = str(row.get("sentinel_status") or "")
            status = {
                "active": "In Progress",
                "closed": "Completed",
                "new": "New",
            }.get(sentinel_status.strip().lower(), sentinel_status or None)
            confidence = latest_confidence.get(incident_guid)

            feed.append(
                DashboardIncident(
                    id=incident_guid,
                    incident_id=str(row.get("incident_number") or incident_guid),
                    title=str(row.get("incident_title") or "Untitled incident"),
                    severity=_normalize_severity(row.get("current_severity")),
                    technology=None,
                    status=status,
                    investigation_stage=(row.get("current_stage") or row.get("current_agent")),
                    agent_confidence=(
                        round(max(0.0, min(100.0, confidence)), 1)
                        if confidence is not None
                        else None
                    ),
                    owner=None,
                    age=_format_age(_incident_time(row), now),
                )
            )
        return feed
