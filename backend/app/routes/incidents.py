from __future__ import annotations

import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_read_session
from app.repositories.dashboard_repository import DashboardRepository
from app.schemas.dashboard import TimeRange
from app.schemas.incident import (
    AgentFailure,
    IncidentDetail,
    IncidentListResponse,
    TimelineEvent,
)
from app.services.incident_service import IncidentService


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["incidents"])


def _service(session: AsyncSession) -> IncidentService:
    return IncidentService(DashboardRepository(session))


@router.get(
    "/incidents",
    response_model=IncidentListResponse,
    response_model_by_alias=True,
)
async def list_incidents(
    session: Annotated[AsyncSession, Depends(get_read_session)],
    time_range: Annotated[TimeRange, Query(description="Incident reporting window")] = TimeRange.TWENTY_FOUR_HOURS,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> IncidentListResponse:
    try:
        return await _service(session).list_incidents(time_range, limit, offset)
    except SQLAlchemyError as exc:
        logger.exception("Incident list query failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Incident database query failed.",
        ) from exc


@router.get(
    "/incidents/{incident_guid}",
    response_model=IncidentDetail,
    response_model_by_alias=True,
)
async def get_incident(
    incident_guid: Annotated[UUID, Path(description="Sentinel incident GUID")],
    session: Annotated[AsyncSession, Depends(get_read_session)],
) -> IncidentDetail:
    try:
        incident = await _service(session).get_incident(incident_guid)
    except SQLAlchemyError as exc:
        logger.exception("Incident detail query failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Incident database query failed.",
        ) from exc
    if incident is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    return incident


@router.get(
    "/incidents/{incident_guid}/timeline",
    response_model=list[TimelineEvent],
    response_model_by_alias=True,
)
async def get_incident_timeline(
    incident_guid: Annotated[UUID, Path(description="Sentinel incident GUID")],
    session: Annotated[AsyncSession, Depends(get_read_session)],
) -> list[TimelineEvent]:
    try:
        return await _service(session).get_timeline(incident_guid)
    except SQLAlchemyError as exc:
        logger.exception("Incident timeline query failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Incident timeline database query failed.",
        ) from exc


@router.get(
    "/agent-executions/failures",
    response_model=list[AgentFailure],
    response_model_by_alias=True,
)
async def get_agent_failures(
    session: Annotated[AsyncSession, Depends(get_read_session)],
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[AgentFailure]:
    try:
        return await _service(session).get_agent_failures(limit)
    except SQLAlchemyError as exc:
        logger.exception("Agent failure query failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Agent execution database query failed.",
        ) from exc
