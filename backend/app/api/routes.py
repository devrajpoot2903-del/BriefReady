"""HTTP routes: health check and analysis endpoint, with rate limiting on analysis."""
from fastapi import APIRouter, Depends, HTTPException, Request

from app.config import get_settings
from app.core.safeguards import RateLimiter, client_key
from app.schemas.analysis import AnalysisResponse, AnalyzeRequest
from app.schemas.health import HealthResponse
from app.services.analysis import AnalysisError, run_analysis

router = APIRouter()
analyze_limiter = RateLimiter(
    get_settings().rate_limit_requests,
    get_settings().rate_limit_window_seconds,
)


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="briefready-api")


def enforce_analysis_limit(request: Request) -> None:
    if not analyze_limiter.allow(client_key(request)):
        raise HTTPException(
            status_code=429,
            detail="Too many analysis requests. Please wait and try again.",
            headers={"Retry-After": str(analyze_limiter.window)},
        )


@router.post(
    "/api/v1/analyze",
    response_model=AnalysisResponse,
    dependencies=[Depends(enforce_analysis_limit)],
)
def analyze(payload: AnalyzeRequest) -> AnalysisResponse:
    try:
        return run_analysis(payload.request_text, get_settings())
    except AnalysisError as error:
        raise HTTPException(status_code=error.status_code, detail=error.message) from error
