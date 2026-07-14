from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_read_session
from app.repositories.dashboard_repository import DashboardRepository
from app.schemas.dashboard import DashboardData, TimeRange
from app.services.dashboard_service import DashboardService


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardData, response_model_by_alias=True)
async def get_dashboard(
    session: Annotated[AsyncSession, Depends(get_read_session)],
    time_range: Annotated[TimeRange, Query(description="Dashboard reporting window")] = TimeRange.TWENTY_FOUR_HOURS,
) -> DashboardData:
    try:
        service = DashboardService(DashboardRepository(session))
        return await service.get_dashboard(time_range)
    except SQLAlchemyError as exc:
        logger.exception("Dashboard database query failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Dashboard database query failed.",
        ) from exc
