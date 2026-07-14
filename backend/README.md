# Bajaj SOC Dashboard Backend

Read-only FastAPI service for the existing Neon PostgreSQL schema. The API reads:

- `public.v_incident_metrics`
- `public.v_agent_execution_details`
- `public.v_incident_timeline`

It does not create, migrate, or update database objects.

## Run

Create and activate the backend virtual environment:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

If PowerShell activation is disabled, run the venv interpreter directly:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The default command intentionally omits `--reload`. On some managed Windows
machines, Uvicorn's reload subprocess cannot create its named pipe and produces
repeated `WinError 5: Access is denied` tracebacks. Restart the server manually
after backend code changes.

The backend loads Neon `PG*` variables from the repository root `.env`.

Useful URLs:

- API documentation: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`
- Dashboard: `http://127.0.0.1:8000/api/dashboard`

The dashboard response is shared by the three frontend views:

- `/dashboard`: incident totals, Copilot executions, severity, classification, confidence, stages, timing, entities, failures, and the incident feed.
- `/incidents`: status and resolution counts, incident trends, severity, classification, timing, entities, and the incident feed.
- `/investigations`: stage pipeline, received/completed/backlog trend, confidence bands, timing trend, stage-by-severity, failures, and open investigation rows.

Counts return `0` when no matching rows exist. Values that cannot be calculated from populated database fields, such as confidence or MTTA, return `null` with an `N/A` display value. Technology, affected users, owners, ServiceNow tickets, and investigation insights remain empty until those source columns are available.

To connect the frontend, set `NEXT_PUBLIC_DATA_MODE=api` in the root `.env` and restart Next.js.
