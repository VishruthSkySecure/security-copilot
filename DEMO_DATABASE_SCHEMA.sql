BEGIN;
 
-- =========================================================
-- 3. AGENT EXECUTIONS
-- One record for every Security Copilot agent execution
-- =========================================================
 
CREATE TABLE IF NOT EXISTS public.agent_executions (
    execution_id                    uuid PRIMARY KEY,
 
    workflow_run_id                 uuid NOT NULL
        REFERENCES public.workflow_runs(workflow_run_id),
 
    agent_order                     integer NOT NULL,
    agent_name                      text NOT NULL,
    agent_status                    text NOT NULL DEFAULT 'STARTED',
 
    ip_address                      text,
    targeted_application           text,
 
    input_payload                   jsonb,
    output_payload                  jsonb,
    output_summary                  text,
    confidence_score                numeric(5,2),
 
    security_copilot_execution_id   text,
    security_copilot_session_id     text,
    security_copilot_prompt_id      text,
    security_copilot_evaluation_id  text,
 
    error_message                   text,
 
    started_at                      timestamptz NOT NULL DEFAULT now(),
    completed_at                    timestamptz,
    created_at                      timestamptz NOT NULL DEFAULT now(),
 
    CONSTRAINT agent_order_check CHECK (
        agent_order BETWEEN 1 AND 5
    ),
 
    CONSTRAINT exact_agent_name_check CHECK (
        agent_name IN (
            'Analysis Agent',
            'Classification Agent',
            'Establish Incident Agent',
            'Communication Agent',
            'Remediation/Containment Agent'
        )
    ),
 
    CONSTRAINT agent_status_check CHECK (
        agent_status IN (
            'STARTED',
            'RUNNING',
            'SUCCEEDED',
            'FAILED',
            'SKIPPED',
            'INSUFFICIENT_DATA'
        )
    )
);
 
CREATE INDEX IF NOT EXISTS ix_agent_execution_workflow
    ON public.agent_executions(workflow_run_id);
 
CREATE INDEX IF NOT EXISTS ix_agent_execution_status
    ON public.agent_executions(agent_status);
 
CREATE INDEX IF NOT EXISTS ix_agent_execution_started
    ON public.agent_executions(started_at DESC);
 
 
-- =========================================================
-- 4. WORKFLOW TIMELINE EVENTS
-- One record for every important Logic App/agent step
-- =========================================================
 
CREATE TABLE IF NOT EXISTS public.workflow_events (
    event_id             uuid PRIMARY KEY,
 
    workflow_run_id      uuid NOT NULL
        REFERENCES public.workflow_runs(workflow_run_id),
 
    sequence_no          integer NOT NULL,
 
    event_source         text NOT NULL,
    stage_name           text NOT NULL,
    agent_name           text,
 
    event_type           text NOT NULL,
    event_status         text NOT NULL,
 
    message              text,
    event_details        jsonb,
 
    occurred_at          timestamptz NOT NULL DEFAULT now(),
    created_at           timestamptz NOT NULL DEFAULT now(),
 
    CONSTRAINT ux_workflow_event_sequence
        UNIQUE (workflow_run_id, sequence_no),
 
    CONSTRAINT event_source_check CHECK (
        event_source IN (
            'SENTINEL',
            'LOGIC_APP',
            'SECURITY_COPILOT',
            'FORTISOAR',
            'ZSCALER',
            'IAM',
            'ANALYST'
        )
    )
);
 
CREATE INDEX IF NOT EXISTS ix_event_workflow_timeline
    ON public.workflow_events(workflow_run_id, sequence_no);
 
CREATE INDEX IF NOT EXISTS ix_event_occurred_at
    ON public.workflow_events(occurred_at DESC);
 
 
-- =========================================================
-- 5. INCIDENT METRICS VIEW
-- Provides open/closed state and MTTD/MTTA/MTTR
-- Durations are returned in seconds
-- =========================================================
 
CREATE OR REPLACE VIEW public.v_incident_metrics AS
SELECT
    i.incident_guid,
    i.incident_number,
    i.incident_arm_id,
    i.incident_title,
    i.incident_url,
 
    i.subscription_id,
    i.resource_group_name,
    i.workspace_name,
 
    i.original_severity,
    i.current_severity,
    i.sentinel_status,
 
    i.classification,
    i.is_true_positive,
    i.resolution_method,
 
    i.current_stage,
    i.current_agent,
    i.targeted_application,
 
    i.first_activity_at,
    i.last_activity_at,
    i.detected_at,
    i.acknowledged_at,
    i.remediated_at,
    i.resolved_at,
    i.closed_at,
 
    CASE
        WHEN i.first_activity_at IS NOT NULL
         AND i.detected_at IS NOT NULL
         AND i.detected_at >= i.first_activity_at
        THEN EXTRACT(
            EPOCH FROM (i.detected_at - i.first_activity_at)
        )
    END AS mttd_seconds,
 
    CASE
        WHEN i.detected_at IS NOT NULL
         AND i.acknowledged_at IS NOT NULL
         AND i.acknowledged_at >= i.detected_at
        THEN EXTRACT(
            EPOCH FROM (i.acknowledged_at - i.detected_at)
        )
    END AS mtta_seconds,
 
    CASE
        WHEN i.detected_at IS NOT NULL
         AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL
         AND COALESCE(i.resolved_at, i.closed_at) >= i.detected_at
        THEN EXTRACT(
            EPOCH FROM (
                COALESCE(i.resolved_at, i.closed_at)
                - i.detected_at
            )
        )
    END AS mttr_seconds,
 
    CASE
        WHEN lower(COALESCE(i.sentinel_status, '')) = 'closed'
        THEN false
        ELSE true
    END AS is_open,
 
    i.created_at,
    i.updated_at
 
FROM public.sentinel_incidents i;
 
 
-- =========================================================
-- 6. INCIDENT TIMELINE VIEW
-- Used by the frontend incident timeline
-- =========================================================
 
CREATE OR REPLACE VIEW public.v_incident_timeline AS
SELECT
    wr.incident_guid,
    i.incident_number,
    i.incident_title,
    i.current_severity,
    i.sentinel_status,
 
    we.workflow_run_id,
    wr.logic_app_run_id,
    wr.workflow_status,
 
    we.event_id,
    we.sequence_no,
    we.event_source,
    we.stage_name,
    we.agent_name,
    we.event_type,
    we.event_status,
    we.message,
    we.event_details,
    we.occurred_at
 
FROM public.workflow_events we
 
INNER JOIN public.workflow_runs wr
    ON wr.workflow_run_id = we.workflow_run_id
 
INNER JOIN public.sentinel_incidents i
    ON i.incident_guid = wr.incident_guid;
 
 
-- =========================================================
-- 7. AGENT EXECUTION DETAIL VIEW
-- Helpful for investigations and execution failure dashboard
-- =========================================================
 
CREATE OR REPLACE VIEW public.v_agent_execution_details AS
SELECT
    i.incident_guid,
    i.incident_number,
    i.incident_title,
    i.current_severity,
    i.sentinel_status,
 
    wr.workflow_run_id,
    wr.logic_app_run_id,
    wr.workflow_status,
 
    ae.execution_id,
    ae.agent_order,
    ae.agent_name,
    ae.agent_status,
    ae.ip_address,
    ae.targeted_application,
 
    ae.input_payload,
    ae.output_payload,
    ae.output_summary,
    ae.confidence_score,
 
    ae.security_copilot_execution_id,
    ae.security_copilot_session_id,
    ae.security_copilot_prompt_id,
    ae.security_copilot_evaluation_id,
 
    ae.error_message,
    ae.started_at,
    ae.completed_at,
 
    CASE
        WHEN ae.completed_at IS NOT NULL
         AND ae.completed_at >= ae.started_at
        THEN EXTRACT(
            EPOCH FROM (ae.completed_at - ae.started_at)
        )
    END AS execution_duration_seconds
 
FROM public.agent_executions ae
 
INNER JOIN public.workflow_runs wr
    ON wr.workflow_run_id = ae.workflow_run_id
 
INNER JOIN public.sentinel_incidents i
    ON i.incident_guid = wr.incident_guid;
 
 
COMMIT;