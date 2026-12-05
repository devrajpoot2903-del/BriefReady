# Defines BriefReady API routes: the health check and the request analysis endpoint.
from fastapi import APIRouter, HTTPException

from app.config import get_settings
from app.schemas.analysis import AnalysisResponse, AnalyzeRequest
from app.schemas.health import HealthResponse
from app.services.analysis import AnalysisError, run_analysis

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="briefready-api")


@router.post("/api/v1/analyze", response_model=AnalysisResponse)
def analyze(payload: AnalyzeRequest) -> AnalysisResponse:
    try:
        return run_analysis(payload.request_text, get_settings())
    except AnalysisError as error:
        raise HTTPException(status_code=error.status_code, detail=error.message) from None
