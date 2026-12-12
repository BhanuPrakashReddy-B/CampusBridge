from datetime import datetime, timezone

from fastapi import APIRouter

from config.config import (
    APP_NAME,
    APP_VERSION
)


router = APIRouter(
    prefix="/health",
    tags=["Health"]
)


# ---------------- HEALTH CHECK ----------------

@router.get("/")
def health_check():

    return {
        "success": True,
        "message": "CampusBridge AI Service is running",
        "service": APP_NAME,
        "version": APP_VERSION,
        "status": "healthy",
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat()
    }