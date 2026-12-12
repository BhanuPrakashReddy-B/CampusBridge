import logging

from contextlib import asynccontextmanager

from fastapi import FastAPI

from config.config import (
    APP_NAME,
    APP_VERSION,
    APP_ENV,
    HOST,
    PORT,
    validate_config
)

from config.rag_config import (
    RAG_COLLECTION_NAME,
    validate_rag_config,
    initialize_rag_directories
)

from src.routes.health import router as health_router
from src.routes.resume import router as resume_router
from src.routes.chatbot import router as chatbot_router
from src.routes.knowledge import router as knowledge_router


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger(__name__)


# ---------------- APPLICATION LIFESPAN ----------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    validate_config()
    validate_rag_config()
    initialize_rag_directories()

    logger.info("%s started", APP_NAME)
    logger.info("Environment: %s", APP_ENV)
    logger.info("Version: %s", APP_VERSION)
    logger.info("RAG collection: %s", RAG_COLLECTION_NAME)

    yield

    logger.info("%s stopped", APP_NAME)


# ---------------- FASTAPI APPLICATION ----------------

app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description=(
        "Internal AI service for CampusBridge, providing "
        "resume analysis, conversational AI and RAG-based "
        "university knowledge retrieval."
    ),
    lifespan=lifespan,

    docs_url=(
        "/docs"
        if APP_ENV == "development"
        else None
    ),

    redoc_url=(
        "/redoc"
        if APP_ENV == "development"
        else None
    ),

    openapi_url=(
        "/openapi.json"
        if APP_ENV == "development"
        else None
    )
)


# ---------------- REGISTER ROUTERS ----------------

app.include_router(
    health_router,
    prefix="/api"
)

app.include_router(
    resume_router,
    prefix="/api"
)

app.include_router(
    chatbot_router,
    prefix="/api"
)

app.include_router(
    knowledge_router,
    prefix="/api"
)


# ---------------- ROOT ENDPOINT ----------------

@app.get("/")
def root():

    return {
        "success": True,
        "message": f"{APP_NAME} is running",
        "version": APP_VERSION
    }


# ---------------- START SERVER ----------------

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        "main:app",
        host=HOST,
        port=PORT,
        reload=APP_ENV == "development"
    )