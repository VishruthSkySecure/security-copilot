from __future__ import annotations

import json
import unittest
from datetime import datetime, timedelta, timezone
from typing import cast
from uuid import uuid4

from app.repositories.dashboard_repository import DashboardRepository
from app.services.dashboard_service import DashboardService


class DashboardServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.service = DashboardService(cast(DashboardRepository, None))
        self.now = datetime(2026, 7, 13, 12, 0, tzinfo=timezone.utc)
        self.start = self.now - timedelta(hours=24)

    def test_empty_database_returns_stable_frontend_contract(self) -> None:
        dashboard = self.service.build_dashboard(
            current_incidents=[],
            previous_incidents=[],
            current_executions=[],
            previous_executions=[],
            range_start=self.start,
            range_end=self.now,
        )

        payload = dashboard.model_dump(by_alias=True, mode="json")
        self.assertEqual(len(payload["kpis"]), 17)
        self.assertEqual(payload["kpis"][0]["key"], "total-incidents")
        self.assertEqual(payload["kpis"][0]["value"], 0)
        metrics = {metric["key"]: metric for metric in payload["kpis"]}
        self.assertEqual(metrics["mtta"]["displayValue"], "N/A")
        self.assertEqual(metrics["mttr"]["displayValue"], "N/A")
        self.assertEqual(metrics["agent-confidence"]["displayValue"], "N/A")
        self.assertIsNone(metrics["agent-confidence"]["value"])
        self.assertIn("lastUpdatedAt", payload)
        self.assertIn("incidentsOverTime", payload)
        self.assertIn("investigationTrend", payload)
        self.assertIn("confidenceDistribution", payload)
        self.assertEqual(payload["stageBySeverity"], [])
        self.assertEqual(payload["incidents"], [])
        self.assertEqual(payload["topUsers"], [])
        self.assertEqual(payload["technologies"], [])

    def test_database_rows_are_aggregated_into_kpis_and_feed(self) -> None:
        active_id = uuid4()
        closed_id = uuid4()
        incidents = [
            {
                "incident_guid": active_id,
                "incident_number": "INC-1001",
                "incident_title": "Password spray detected",
                "current_severity": "High",
                "sentinel_status": "Active",
                "is_open": True,
                "classification": "True Positive",
                "is_true_positive": True,
                "resolution_method": None,
                "current_stage": "Analysis",
                "current_agent": "Analysis Agent",
                "targeted_application": "Azure Portal",
                "detected_at": self.now - timedelta(minutes=15),
                "created_at": self.now - timedelta(minutes=15),
                "mtta_seconds": 300,
                "mttr_seconds": None,
            },
            {
                "incident_guid": closed_id,
                "incident_number": "INC-1000",
                "incident_title": "Closed test incident",
                "current_severity": "Medium",
                "sentinel_status": "Closed",
                "is_open": False,
                "classification": "False Positive",
                "is_true_positive": False,
                "resolution_method": "Automated",
                "current_stage": "Completed",
                "current_agent": "Remediation/Containment Agent",
                "targeted_application": "Azure Portal",
                "detected_at": self.now - timedelta(hours=2),
                "created_at": self.now - timedelta(hours=2),
                "mtta_seconds": 600,
                "mttr_seconds": 3600,
            },
        ]
        executions = [
            {
                "incident_guid": active_id,
                "execution_id": uuid4(),
                "agent_status": "SUCCEEDED",
                "confidence_score": 88,
                "ip_address": "203.0.113.10",
                "targeted_application": "Azure Portal",
                "output_summary": json.dumps(
                    {"Status": "Completed", "ExecutionId": str(uuid4()), "Error": None}
                ),
                "started_at": self.now - timedelta(minutes=10),
            },
            {
                "incident_guid": active_id,
                "execution_id": uuid4(),
                "agent_status": "FAILED",
                "confidence_score": None,
                "ip_address": "203.0.113.10",
                "targeted_application": "Azure Portal",
                "output_summary": json.dumps(
                    {"Status": "Failed", "ExecutionId": str(uuid4()), "Error": "Agent failed"}
                ),
                "started_at": self.now - timedelta(minutes=5),
            },
        ]

        dashboard = self.service.build_dashboard(
            current_incidents=incidents,
            previous_incidents=[],
            current_executions=executions,
            previous_executions=[],
            range_start=self.start,
            range_end=self.now,
        )
        metrics = {metric.key: metric for metric in dashboard.kpis}

        self.assertEqual(metrics["total-incidents"].value, 2)
        self.assertEqual(metrics["open-incidents"].value, 1)
        self.assertEqual(metrics["closed-incidents"].value, 1)
        self.assertEqual(metrics["high-severity"].value, 1)
        self.assertEqual(metrics["medium-severity"].value, 1)
        self.assertEqual(metrics["low-severity"].value, 0)
        self.assertEqual(metrics["automatically-resolved"].value, 1)
        self.assertEqual(metrics["copilot-analyzed"].value, 1)
        self.assertEqual(metrics["copilot-submitted"].value, 2)
        self.assertEqual(metrics["pending-agent-executions"].value, 0)
        self.assertEqual(metrics["agent-confidence"].value, 88)
        self.assertEqual(metrics["agent-failures"].value, 1)
        self.assertEqual(metrics["mtta"].display_value, "7m 30s")
        self.assertEqual(metrics["mttr"].display_value, "1h 0m")
        self.assertEqual(dashboard.top_ip_addresses[0].name, "203.0.113.10")
        self.assertEqual(dashboard.top_applications[0].count, 2)
        self.assertEqual(dashboard.incidents[0].status, "In Progress")
        self.assertEqual(dashboard.incidents[0].agent_confidence, 88)

    def test_pending_output_summary_is_not_counted_as_analyzed(self) -> None:
        incident_id = uuid4()
        pending_execution_id = uuid4()
        execution = {
            "incident_guid": incident_id,
            "execution_id": uuid4(),
            "agent_status": "SUCCEEDED",
            "confidence_score": None,
            "ip_address": None,
            "targeted_application": None,
            "output_summary": json.dumps(
                {
                    "Status": "Pending",
                    "NumRuns": 0,
                    "ExecutionId": str(pending_execution_id),
                    "EndTime": None,
                    "Error": None,
                    "FetchSkillInputs": {
                        "IPAddress": "2409:40f2:100d:a876:4000:bf1e:22de:f8ba",
                        "TargetedApplication": "",
                    },
                }
            ),
            "started_at": self.now - timedelta(minutes=5),
        }

        dashboard = self.service.build_dashboard(
            current_incidents=[],
            previous_incidents=[],
            current_executions=[execution],
            previous_executions=[],
            range_start=self.start,
            range_end=self.now,
        )
        metrics = {metric.key: metric for metric in dashboard.kpis}

        self.assertEqual(metrics["copilot-analyzed"].value, 0)
        self.assertEqual(metrics["copilot-submitted"].value, 1)
        self.assertEqual(metrics["pending-agent-executions"].value, 1)
        self.assertEqual(metrics["agent-failures"].value, 0)
        self.assertEqual(
            dashboard.top_ip_addresses[0].name,
            "2409:40f2:100d:a876:4000:bf1e:22de:f8ba",
        )


if __name__ == "__main__":
    unittest.main()
