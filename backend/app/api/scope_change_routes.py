"""HTTP endpoint for comparing an original request with one follow-up."""
from fastapi import APIRouter, Depends, HTTPException

from app.api.routes import enforce_analysis_limit
from app.config import get_settings
from app.schemas.scope_change import ScopeChangeRequest, ScopeChangeResponse
from app.services.scope_change import ScopeChangeError, run_scope_change_analysis

router = APIRouter()


@router.post(
    "/api/v1/scope-changes",
    response_model=ScopeChangeResponse,
    dependencies=[Depends(enforce_analysis_limit)],
)
def compare_scope_changes(payload: ScopeChangeRequest) -> ScopeChangeResponse:
    try:
        return run_scope_change_analysis(
            payload.original_request,
            payload.follow_up,
            get_settings(),
        )
    except ScopeChangeError as error:
        raise HTTPException(
            status_code=error.status_code,
            detail=error.message,
        ) from error
