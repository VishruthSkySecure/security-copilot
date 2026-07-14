# Bajaj Finserv SOC Action Dashboard

## Purpose

This project is a simple demo-ready SOC dashboard flow for Microsoft Sentinel incidents enriched by Microsoft Security Copilot and downstream remediation systems.

The goal for the demo is not to over-engineer the system. The goal is to show a clean end-to-end flow:

```text
Microsoft Sentinel
    -> Automation Rule
    -> Logic App
    -> Execute Security Copilot
    -> PostgreSQL: logic_app_raw_data (one row per workflow/agent event)
    -> Processing Backend
    -> PostgreSQL: incidents + dashboard_kpis
    -> FastAPI Read API
    -> Next.js Dashboard
```

The Logic App appends every workflow and agent-stage event to PostgreSQL. A processing backend groups those raw events by workflow run, converts them into the current incident state, and calculates KPI snapshots. The frontend reads those results through FastAPI.

## Current Demo Database Decision

The current demo uses exactly three tables:

1. `logic_app_raw_data` stores one raw event for every workflow start, agent result, skipped stage, failure, action result, and workflow completion.
2. `incidents` stores the latest processed state of each incident, including entities, Copilot results, ticket information, and remediation status.
3. `dashboard_kpis` stores backend-calculated KPI snapshots and chart datasets.

The executable schema is in `DEMO_DATABASE_SCHEMA.sql`. The older normalized six-table design below is retained only as a future production reference and is not part of the current demo implementation.

## Final Demo Stack

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | Next.js App Router + TypeScript | Fast dashboard development and clean routing |
| UI | Tailwind CSS + shadcn/ui | Professional SOC-style interface |
| Charts | Recharts | Simple KPI charts and trend graphs |
| Backend | FastAPI | Lightweight async Python API |
| Validation | Pydantic | Strong request/response validation |
| ORM | SQLAlchemy 2.0 Async | Production-ready DB access pattern |
| Database | PostgreSQL | Reliable relational store for incident/KPI data |
| Dashboard Refresh | Polling | Simple and reliable for the demo |

## Important Decision: No WebSockets for Demo

WebSockets are not required for tomorrow's demo.

The frontend will refresh by polling backend APIs every few seconds:

```text
Dashboard opens
    -> GET /api/dashboard
    -> GET /api/incidents
    -> GET /api/stats/severity
    -> GET /api/stats/incidents-over-time
    -> GET /api/stats/users
    -> GET /api/stats/ip
    -> GET /api/stats/apps
    -> GET /api/stats/technology

Every 5 seconds
    -> Repeat dashboard/stat/feed fetches
    -> Update UI
```

Example frontend refresh logic:

```ts
useEffect(() => {
  fetchDashboardData();

  const intervalId = window.setInterval(() => {
    fetchDashboardData();
  }, 5000);

  return () => window.clearInterval(intervalId);
}, []);
```

This is enough to demonstrate "near real-time" updates after Logic App posts a new incident into FastAPI.

## Architecture

```text
Microsoft Sentinel
    |
    | Incident created or updated
    v
Automation Rule
    |
    v
Logic App
    |
    | Runs Security Copilot promptbook/agent
    | Parses Copilot result
    | Optionally creates ServiceNow/Zscaler/FortiSOAR actions
    v
POST /api/incidents
    |
    v
FastAPI
    |
    | Validate payload with Pydantic
    | Upsert incident
    | Store Copilot output
    | Store entities
    | Store remediation state
    | Store investigation timeline events
    v
PostgreSQL
    |
    v
Next.js Dashboard
    |
    | Polls backend every 5 seconds
    v
Updated KPI cards, charts, incident table, and investigation timeline
```

## Data Source Rule

Security Copilot should not be treated as the source of truth for incident lifecycle KPIs.

Use this split:

| Data | Source of Truth |
| --- | --- |
| Incident count | Sentinel incident data |
| Open/closed/in-progress status | Sentinel incident status |
| Severity | Sentinel incident severity |
| Created/acknowledged/closed timestamps | Sentinel incident timestamps |
| MTTA/MTTR | Calculated from Sentinel timestamps |
| Entities/users/IPs/apps | Sentinel incident entities and alert entities |
| Copilot confidence | Security Copilot response captured by Logic App |
| Investigation stage | Custom workflow state captured by Logic App/FastAPI |
| ServiceNow ticket/status | Logic App or ServiceNow connector response |
| Remediation status | Logic App/action tool output |

For the demo, the Logic App can send all fields in one payload to FastAPI.

## Project Structure

```text
backend/
  app/
    main.py
    core/
      config.py
      database.py
    models/
      __init__.py
      incident.py
      agent_execution.py
      entity.py
      remediation.py
      event.py
      raw_ingestion_log.py
    schemas/
      __init__.py
      incident.py
      dashboard.py
      stats.py
    routes/
      __init__.py
      health.py
      incidents.py
      dashboard.py
      stats.py
    services/
      __init__.py
      incident_service.py
      dashboard_service.py
      stats_service.py
    utils/
      __init__.py
      time.py
  alembic/
  alembic.ini
  requirements.txt
  .env.example

frontend/
  src/
    app/
      dashboard/
        page.tsx
      incidents/
        page.tsx
      investigations/
        [id]/
          page.tsx
    components/
      cards/
      charts/
      tables/
      widgets/
    lib/
      api.ts
    types/
      incident.ts
      dashboard.ts
```

## Future Production Database Design (Not Used in Current Demo)

The following six-table design is a future normalization option. The active demo uses the three-table schema described above.

### 1. incidents

Stores the latest known state of each Sentinel incident.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| incident_id | text | Unique Sentinel incident ID/number |
| title | text | Incident title |
| description | text | Incident description |
| severity | text | High, Medium, Low, Informational |
| status | text | New, Active, In Progress, Closed |
| technology | text | Azure, Defender, Identity, AWS, etc. |
| owner | text | Assigned analyst/team |
| classification | text | True Positive, False Positive, Benign Positive |
| created_time | timestamptz | Sentinel created time |
| updated_time | timestamptz | Sentinel last updated time |
| acknowledged_time | timestamptz | First acknowledgement or first modified time |
| closed_time | timestamptz | Closed time |
| raw_payload | jsonb | Original incident object |
| created_at | timestamptz | DB insert time |
| updated_at | timestamptz | DB update time |

### 2. agent_executions

Stores Security Copilot output for each incident.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| incident_id | uuid | FK to incidents.id |
| agent_name | text | Copilot agent/promptbook name |
| status | text | Success, Failed, Running |
| confidence | numeric | Demo confidence score |
| summary | text | Copilot investigation summary |
| recommended_severity | text | Copilot recommended severity |
| stage | text | Current investigation stage |
| started_at | timestamptz | Agent start time |
| completed_at | timestamptz | Agent completion time |
| raw_output | jsonb | Full Copilot response |

### 3. entities

Stores users, IPs, applications, devices, and other entities related to an incident.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| incident_id | uuid | FK to incidents.id |
| entity_type | text | USER, IP, APPLICATION, DEVICE, URL, FILE |
| entity_value | text | Entity value |

Example rows:

| entity_type | entity_value |
| --- | --- |
| USER | john@company.com |
| IP | 185.199.108.153 |
| APPLICATION | Azure Portal |

### 4. remediations

Stores ticketing and remediation tool state.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| incident_id | uuid | FK to incidents.id, unique |
| servicenow_ticket | text | Ticket number |
| servicenow_status | text | Created, Pending, Approved, Closed |
| zscaler_status | text | Blocked, Pending, Failed |
| fortisoar_status | text | Triggered, Completed, Failed |
| remediation_status | text | Pending, In Progress, Completed, Failed |

### 5. events

Powers the investigation timeline.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| incident_id | uuid | FK to incidents.id |
| stage | text | Agent Started, SigninLogs Query, CA Validation, Threat Confirmed |
| status | text | Started, Completed, Failed |
| message | text | Timeline display message |
| timestamp | timestamptz | Event time |
| metadata | jsonb | Optional extra details |

### 6. raw_ingestion_logs

Stores original Logic App payloads for debugging.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| source | text | logic_app, seed_script, test_client |
| payload | jsonb | Full request body |
| received_at | timestamptz | Ingestion time |

## Suggested PostgreSQL DDL

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  severity text NOT NULL,
  status text NOT NULL,
  technology text,
  owner text,
  classification text,
  created_time timestamptz NOT NULL,
  updated_time timestamptz,
  acknowledged_time timestamptz,
  closed_time timestamptz,
  raw_payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE agent_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  agent_name text NOT NULL,
  status text NOT NULL,
  confidence numeric,
  summary text,
  recommended_severity text,
  stage text,
  started_at timestamptz,
  completed_at timestamptz,
  raw_output jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_value text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE remediations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL UNIQUE REFERENCES incidents(id) ON DELETE CASCADE,
  servicenow_ticket text,
  servicenow_status text,
  zscaler_status text,
  fortisoar_status text,
  remediation_status text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  stage text NOT NULL,
  status text NOT NULL,
  message text,
  timestamp timestamptz DEFAULT now() NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL
);

CREATE TABLE raw_ingestion_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_severity ON incidents(severity);
CREATE INDEX idx_incidents_created_time ON incidents(created_time DESC);
CREATE INDEX idx_incidents_technology ON incidents(technology);
CREATE INDEX idx_entities_type_value ON entities(entity_type, entity_value);
CREATE INDEX idx_events_incident_time ON events(incident_id, timestamp ASC);
```

## Logic App Payload

The Logic App should send one consolidated JSON payload to FastAPI.

```json
{
  "incident": {
    "incidentId": "INC-100245",
    "title": "Suspicious sign-in from risky IP",
    "description": "Multiple failed sign-ins followed by successful MFA.",
    "severity": "High",
    "status": "Active",
    "technology": "Microsoft Entra ID",
    "owner": "SOC L1",
    "classification": null,
    "createdTime": "2026-07-13T09:00:00Z",
    "updatedTime": "2026-07-13T09:10:00Z",
    "acknowledgedTime": "2026-07-13T09:05:00Z",
    "closedTime": null
  },
  "agent": {
    "agentName": "Security Copilot Investigation Agent",
    "status": "Success",
    "confidence": 87,
    "summary": "Risky sign-in confirmed from unusual geography. Recommend user session revoke and password reset.",
    "recommendedSeverity": "High",
    "stage": "Threat Confirmed",
    "startedAt": "2026-07-13T09:01:00Z",
    "completedAt": "2026-07-13T09:04:00Z"
  },
  "entities": [
    {
      "entityType": "USER",
      "entityValue": "john@company.com"
    },
    {
      "entityType": "IP",
      "entityValue": "185.199.108.153"
    },
    {
      "entityType": "APPLICATION",
      "entityValue": "Azure Portal"
    }
  ],
  "remediation": {
    "servicenowTicket": "RITM0012455",
    "servicenowStatus": "Created",
    "zscalerStatus": "Pending",
    "fortisoarStatus": "Triggered",
    "remediationStatus": "In Progress"
  },
  "events": [
    {
      "stage": "Incident Received",
      "status": "Completed",
      "message": "Incident received from Microsoft Sentinel.",
      "timestamp": "2026-07-13T09:00:00Z"
    },
    {
      "stage": "Security Copilot",
      "status": "Completed",
      "message": "Copilot investigation completed with high confidence.",
      "timestamp": "2026-07-13T09:04:00Z"
    }
  ]
}
```

## Backend APIs

### Health

```text
GET /api/health
```

Response:

```json
{
  "status": "ok"
}
```

### Ingest Incident

```text
POST /api/incidents
```

Used by Logic App.

Backend behavior:

1. Validate payload.
2. Insert raw payload into `raw_ingestion_logs`.
3. Upsert `incidents` by `incident_id`.
4. Insert `agent_executions`.
5. Replace or insert `entities`.
6. Upsert `remediations`.
7. Insert `events`.
8. Return success response.

Response:

```json
{
  "status": "success",
  "incidentId": "INC-100245",
  "message": "Incident ingested successfully"
}
```

### Dashboard Summary

```text
GET /api/dashboard
```

Response:

```json
{
  "totalIncidents": 1248,
  "openIncidents": 324,
  "closedIncidents": 800,
  "inProgressIncidents": 124,
  "highSeverity": 186,
  "mtta": "12m",
  "mttr": "1h 10m",
  "averageConfidence": 87
}
```

### Incident Feed

```text
GET /api/incidents?limit=25&offset=0
```

Returns latest incidents sorted by `created_time desc`.

### Incident Details

```text
GET /api/incidents/{incident_id}
```

Returns:

- Incident details
- Latest Copilot execution
- Entities
- Remediation
- Timeline events

### Stats APIs

```text
GET /api/stats/severity
GET /api/stats/incidents-over-time
GET /api/stats/users
GET /api/stats/ip
GET /api/stats/apps
GET /api/stats/technology
GET /api/stats/classification
```

## KPI Formulas

### Total Incidents

```sql
SELECT COUNT(*) FROM incidents;
```

### Open Incidents

```sql
SELECT COUNT(*)
FROM incidents
WHERE status IN ('New', 'Active', 'In Progress');
```

### Closed Incidents

```sql
SELECT COUNT(*)
FROM incidents
WHERE status = 'Closed';
```

### In Progress

```sql
SELECT COUNT(*)
FROM incidents
WHERE status IN ('Active', 'In Progress');
```

### High Severity

```sql
SELECT COUNT(*)
FROM incidents
WHERE severity = 'High';
```

### Severity Distribution

```sql
SELECT severity, COUNT(*) AS count
FROM incidents
GROUP BY severity
ORDER BY count DESC;
```

### Incidents Over Time

```sql
SELECT date_trunc('day', created_time) AS bucket, COUNT(*) AS count
FROM incidents
GROUP BY bucket
ORDER BY bucket ASC;
```

### MTTA

Mean Time To Acknowledge:

```sql
SELECT AVG(EXTRACT(EPOCH FROM acknowledged_time - created_time)) AS avg_seconds
FROM incidents
WHERE acknowledged_time IS NOT NULL;
```

### MTTR

Mean Time To Resolve:

```sql
SELECT AVG(EXTRACT(EPOCH FROM closed_time - created_time)) AS avg_seconds
FROM incidents
WHERE closed_time IS NOT NULL;
```

### Average Copilot Confidence

```sql
SELECT AVG(confidence)
FROM agent_executions
WHERE confidence IS NOT NULL;
```

### Top Affected Users

```sql
SELECT entity_value, COUNT(*) AS count
FROM entities
WHERE entity_type = 'USER'
GROUP BY entity_value
ORDER BY count DESC
LIMIT 10;
```

### Top IP Addresses

```sql
SELECT entity_value, COUNT(*) AS count
FROM entities
WHERE entity_type = 'IP'
GROUP BY entity_value
ORDER BY count DESC
LIMIT 10;
```

### Top Applications

```sql
SELECT entity_value, COUNT(*) AS count
FROM entities
WHERE entity_type = 'APPLICATION'
GROUP BY entity_value
ORDER BY count DESC
LIMIT 10;
```

### Technology Distribution

```sql
SELECT technology, COUNT(*) AS count
FROM incidents
WHERE technology IS NOT NULL
GROUP BY technology
ORDER BY count DESC;
```

## Frontend Dashboard Plan

Build frontend after backend and seed data are working.

### Dashboard Page

Route:

```text
/dashboard
```

Sections:

1. KPI cards
   - Total incidents
   - Open incidents
   - Closed incidents
   - In progress
   - High severity
   - MTTA
   - MTTR
   - Average Copilot confidence

2. Charts
   - Severity distribution donut chart
   - Incidents over time line chart
   - Top affected users bar chart
   - Top IP addresses bar chart
   - Top applications bar chart
   - Technology distribution chart

3. Incident feed
   - Incident ID
   - Title
   - Severity
   - Status
   - Technology
   - Owner
   - ServiceNow ticket
   - Created time

4. Investigation timeline
   - Shows events for selected incident
   - Shows Copilot summary
   - Shows remediation status

### Polling Strategy

Use one dashboard data loader that fetches all required APIs.

```ts
async function fetchDashboardData() {
  const [
    dashboard,
    incidents,
    severity,
    incidentsOverTime,
    users,
    ips,
    apps,
    technology,
  ] = await Promise.all([
    api.getDashboard(),
    api.getIncidents(),
    api.getSeverityStats(),
    api.getIncidentsOverTime(),
    api.getTopUsers(),
    api.getTopIps(),
    api.getTopApps(),
    api.getTechnologyDistribution(),
  ]);

  return {
    dashboard,
    incidents,
    severity,
    incidentsOverTime,
    users,
    ips,
    apps,
    technology,
  };
}
```

Refresh every 5 seconds for the demo.

## Implementation Sequence

### Phase 1: Backend Foundation

1. Create `backend/` folder.
2. Add FastAPI app.
3. Add Pydantic settings.
4. Add async SQLAlchemy database connection.
5. Add health route.
6. Add Alembic.
7. Future only: create a normalized migration if the demo schema is expanded.

Deliverable:

```text
GET /api/health returns {"status": "ok"}
Database tables are created.
```

### Phase 2: Incident Ingestion

1. Add incident payload schemas.
2. Add SQLAlchemy models.
3. Add `IncidentService`.
4. Implement `POST /api/incidents`.
5. Add sample JSON payload.
6. Test ingestion using curl/Postman.

Deliverable:

```text
Logic App style payload is saved into PostgreSQL.
```

### Phase 3: Dashboard APIs

1. Implement `GET /api/dashboard`.
2. Implement `GET /api/incidents`.
3. Implement `GET /api/incidents/{incident_id}`.
4. Implement stats endpoints.
5. Format MTTA/MTTR as display strings.

Deliverable:

```text
Backend can fully power dashboard cards, charts, feed, and details.
```

### Phase 4: Seed Demo Data

1. Add seed script or JSON fixtures.
2. Create 20-50 realistic incidents.
3. Include mixed severities, statuses, technologies, users, IPs, apps.
4. Include ServiceNow ticket examples.
5. Include timeline events for selected incidents.

Deliverable:

```text
Dashboard looks populated even before real Logic App integration.
```

### Phase 5: Frontend

1. Create Next.js app.
2. Add Tailwind and shadcn/ui.
3. Add API client.
4. Add KPI cards.
5. Add Recharts charts.
6. Add incident table.
7. Add selected incident detail/timeline.
8. Add polling every 5 seconds.

Deliverable:

```text
Dashboard updates automatically after new backend ingestion.
```

### Phase 6: Demo Flow

For the demo:

1. Open dashboard.
2. Show current KPIs.
3. Trigger sample Logic App payload or run seed POST request.
4. Wait up to 5 seconds.
5. Dashboard updates.
6. Open new incident detail.
7. Show Copilot summary, entities, remediation, and timeline.

## Demo Priority

Build in this order:

1. Backend health route
2. Database schema
3. Incident ingestion
4. Dashboard summary API
5. Incident feed API
6. Stats APIs
7. Seed data
8. Frontend dashboard
9. Polish UI

Do not build these for tomorrow unless extra time remains:

- WebSockets
- Authentication
- Multi-tenant RBAC
- Full Sentinel API integration
- Real ServiceNow bidirectional sync
- Complex workflow state machine
- Dashboard caching

## Environment Variables

Backend `.env`:

```env
APP_NAME=Bajaj Finserv SOC Action API
APP_ENV=development
API_PREFIX=/api

POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=bajaj_soc_action
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_SSLMODE=disable

CORS_ORIGINS=http://localhost:3000
```

Frontend `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
NEXT_PUBLIC_POLL_INTERVAL_MS=5000
```

## Local Run Plan

Backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:3000/dashboard
```

## Acceptance Criteria

The demo is ready when:

- `POST /api/incidents` stores a full incident payload.
- `GET /api/dashboard` returns accurate KPI values.
- `GET /api/incidents` returns latest incident feed.
- Stats APIs return chart-ready arrays.
- Next.js dashboard renders cards, charts, and table.
- Polling updates the dashboard within 5 seconds after a new incident is posted.
- Selected incident shows Copilot summary, entities, remediation, and timeline.

## Final Recommendation

For tomorrow, keep it simple:

```text
Logic App posts data.
FastAPI validates and stores data.
PostgreSQL is the source of truth.
Next.js polls every 5 seconds.
Dashboard updates automatically.
```

This gives a clean, believable SOC workflow without spending demo time on infrastructure complexity.
