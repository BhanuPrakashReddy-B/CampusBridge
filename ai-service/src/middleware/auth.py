import secrets

from fastapi import Header, HTTPException

from config.config import AI_SERVICE_SECRET


# ---------------- VERIFY SERVICE SECRET ----------------

def verify_service_secret(
    x_service_secret: str | None = Header(default=None)
) -> None:

    if not AI_SERVICE_SECRET:

        raise HTTPException(
            status_code=503,
            detail="Internal authentication is unavailable"
        )

    if not x_service_secret:

        raise HTTPException(
            status_code=401,
            detail="Service authentication is required"
        )

    if not secrets.compare_digest(
        x_service_secret.encode("utf-8"),
        AI_SERVICE_SECRET.encode("utf-8")
    ):

        raise HTTPException(
            status_code=403,
            detail="Invalid service credentials"
        )