import os
from pathlib import Path

from dotenv import load_dotenv


# ---------------- BASE DIRECTORY ----------------

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")


# ---------------- APPLICATION ----------------

APP_NAME = os.getenv("APP_NAME", "CampusBridge AI Service")

APP_VERSION = os.getenv("APP_VERSION", "1.0.0")

APP_ENV = os.getenv("APP_ENV", "development")

HOST = os.getenv("HOST", "127.0.0.1")

PORT = int(os.getenv("PORT", "8000"))


# ---------------- SERVICE AUTHENTICATION ----------------

AI_SERVICE_SECRET = os.getenv("AI_SERVICE_SECRET", "")


# ---------------- GOOGLE GEMINI ----------------

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "")

LLM_MODEL = os.getenv(
    "LLM_MODEL",
    "gemini-3.5-flash-lite"
)


# ---------------- EMBEDDING MODEL ----------------

EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "sentence-transformers/all-MiniLM-L6-v2"
)


# ---------------- RESUME CONFIGURATION ----------------

MAX_RESUME_SIZE_MB = int(
    os.getenv("MAX_RESUME_SIZE_MB", "5")
)

MAX_RESUME_SIZE = MAX_RESUME_SIZE_MB * 1024 * 1024

MAX_RESUME_PAGES = int(
    os.getenv("MAX_RESUME_PAGES", "10")
)

MAX_JOB_DESCRIPTION_LENGTH = int(
    os.getenv("MAX_JOB_DESCRIPTION_LENGTH", "15000")
)


# ---------------- RAG CONFIGURATION ----------------

VECTORSTORE_DIR = BASE_DIR / "vectorstore"

COLLECTION_NAME = "campusbridge_knowledge"

CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "500"))

CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "50"))

RETRIEVAL_K = int(os.getenv("RETRIEVAL_K", "5"))


# ---------------- CONFIGURATION VALIDATION ----------------

def validate_config():

    if len(AI_SERVICE_SECRET) < 32:
        raise ValueError(
            "AI_SERVICE_SECRET must contain at least 32 characters"
        )

    if AI_SERVICE_SECRET == "replace_with_generated_secret":
        raise ValueError(
            "Generate a secure AI_SERVICE_SECRET"
        )

    if not 1 <= PORT <= 65535:
        raise ValueError("Invalid PORT")

    if MAX_RESUME_SIZE_MB <= 0:
        raise ValueError("MAX_RESUME_SIZE_MB must be positive")

    if MAX_RESUME_PAGES <= 0:
        raise ValueError("MAX_RESUME_PAGES must be positive")

    if MAX_JOB_DESCRIPTION_LENGTH <= 0:
        raise ValueError("Invalid MAX_JOB_DESCRIPTION_LENGTH")

    if CHUNK_SIZE <= 0:
        raise ValueError("CHUNK_SIZE must be positive")

    if not 0 <= CHUNK_OVERLAP < CHUNK_SIZE:
        raise ValueError("Invalid CHUNK_OVERLAP")

    if RETRIEVAL_K <= 0:
        raise ValueError("RETRIEVAL_K must be positive")


# ---------------- API KEY VALIDATION ----------------

def require_api_key():

    if not GOOGLE_API_KEY or GOOGLE_API_KEY == "your_google_api_key":
        raise ValueError(
            "GOOGLE_API_KEY is missing from the .env file"
        )

    return GOOGLE_API_KEY