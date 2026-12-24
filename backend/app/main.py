import logging

from fastapi import APIRouter, FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.middleware.sessions import SessionMiddleware

from app.core.config import get_settings
from app.core.db import Db
from app.routers import admin, auth, community, donations, events
from app.schemas import SiteConfigOut

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")

settings = get_settings()
is_production = settings.environment == "production"

app = FastAPI(
    title="Guruji Sangat Portland API",
    docs_url=None if is_production else "/api/docs",
    redoc_url=None,
    openapi_url=None if is_production else "/api/openapi.json",
)

# Holds only the short-lived Google sign-in state, not the member's session.
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.secret_key.get_secret_value(),
    session_cookie="guruseva_oauth",
    max_age=600,
    same_site="lax",
    https_only=settings.secure_cookies,
)


@app.middleware("http")
async def block_cross_site_writes(request: Request, call_next):
    """Browsers send Origin on writes; refuse any that come from another website."""
    origin = request.headers.get("origin")
    if request.method not in ("GET", "HEAD", "OPTIONS") and origin not in (
        None,
        settings.site_url,
    ):
        return JSONResponse({"detail": "Cross-site request refused."}, status_code=403)
    response = await call_next(request)
    response.headers.setdefault("Cache-Control", "no-store")
    return response


api = APIRouter(prefix="/api")


@api.get("/health", tags=["system"])
def health(db: Db) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


@api.get("/config", tags=["system"])
def site_config() -> SiteConfigOut:
    return SiteConfigOut(
        google_enabled=settings.google_enabled,
        donations_enabled=settings.donations_enabled,
        nonprofit_legal_name=settings.nonprofit_legal_name,
        nonprofit_ein=settings.nonprofit_ein,
    )


for module in (auth, events, community, donations, admin):
    api.include_router(module.router)
app.include_router(api)
