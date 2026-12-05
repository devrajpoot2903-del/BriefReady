"""FastAPI entry point: middleware order, CORS, validation error handling, and router registration."""
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.api.scope_change_routes import router as scope_change_router
from app.config import get_settings
from app.core.safeguards import AccessLog, BodySizeLimit

settings = get_settings()
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")

app = FastAPI(title="BriefReady API", version="0.4.0")

# Added last = outermost. CORS wraps everything so error responses still carry CORS headers.
app.add_middleware(BodySizeLimit, max_bytes=settings.max_request_bytes)
app.add_middleware(AccessLog)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    detail = (
        "Invalid request. original_request and follow_up must be non-blank "
        "and at most 10,000 characters."
        if request.url.path == "/api/v1/scope-changes"
        else "Invalid request. request_text must be non-blank and at most 10,000 characters."
    )
    return JSONResponse(status_code=422, content={"detail": detail})


app.include_router(router)
app.include_router(scope_change_router)
