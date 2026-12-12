import os

from config.config import (
    BASE_DIR,
    EMBEDDING_MODEL
)


# ---------------- STORAGE CONFIGURATION ----------------

RAG_DATA_DIR = BASE_DIR / "data"

RAG_DOCUMENTS_DIR = RAG_DATA_DIR / "documents"

RAG_PROCESSED_DIR = RAG_DATA_DIR / "processed"

RAG_VECTORSTORE_DIR = BASE_DIR / "vectorstore"


# ---------------- VECTOR STORE CONFIGURATION ----------------

RAG_COLLECTION_NAME = os.getenv(
    "RAG_COLLECTION_NAME",
    "campusbridge_knowledge_gemini_v2"
)

RAG_EMBEDDING_MODEL = EMBEDDING_MODEL

RAG_EMBEDDING_DIMENSION = 768

RAG_DISTANCE_METRIC = "cosine"


# ---------------- CHUNKING CONFIGURATION ----------------

RAG_CHUNK_SIZE = int(
    os.getenv("RAG_CHUNK_SIZE", "200")
)

RAG_CHUNK_OVERLAP = int(
    os.getenv("RAG_CHUNK_OVERLAP", "30")
)


# ---------------- RETRIEVAL CONFIGURATION ----------------

RAG_RETRIEVAL_K = int(
    os.getenv("RAG_RETRIEVAL_K", "5")
)

RAG_RETRIEVAL_CANDIDATES = int(
    os.getenv("RAG_RETRIEVAL_CANDIDATES", "15")
)

RAG_SIMILARITY_THRESHOLD = float(
    os.getenv("RAG_SIMILARITY_THRESHOLD", "0.35")
)


# ---------------- CONVERSATION CONFIGURATION ----------------

RAG_MAX_HISTORY_MESSAGES = int(
    os.getenv("RAG_MAX_HISTORY_MESSAGES", "10")
)

RAG_MAX_QUESTION_LENGTH = int(
    os.getenv("RAG_MAX_QUESTION_LENGTH", "2000")
)

RAG_MAX_CONTEXT_LENGTH = int(
    os.getenv("RAG_MAX_CONTEXT_LENGTH", "12000")
)


# ---------------- PDF CONFIGURATION ----------------

RAG_MAX_PDF_SIZE_MB = int(
    os.getenv("RAG_MAX_PDF_SIZE_MB", "20")
)

RAG_MAX_PDF_SIZE = (
    RAG_MAX_PDF_SIZE_MB * 1024 * 1024
)

RAG_MAX_PDF_PAGES = int(
    os.getenv("RAG_MAX_PDF_PAGES", "300")
)


# ---------------- WEBSITE CONFIGURATION ----------------

RAG_WEB_TIMEOUT_SECONDS = int(
    os.getenv("RAG_WEB_TIMEOUT_SECONDS", "15")
)

RAG_MAX_WEB_SIZE_MB = int(
    os.getenv("RAG_MAX_WEB_SIZE_MB", "5")
)

RAG_MAX_WEB_SIZE = (
    RAG_MAX_WEB_SIZE_MB * 1024 * 1024
)

RAG_MAX_WEB_TEXT_LENGTH = int(
    os.getenv("RAG_MAX_WEB_TEXT_LENGTH", "200000")
)

RAG_ALLOWED_DOMAINS = tuple(

    domain.strip().lower().rstrip(".")

    for domain in os.getenv(
        "RAG_ALLOWED_DOMAINS",
        "sastra.edu"
    ).split(",")

    if domain.strip()
)


# ---------------- CHATBOT CONFIGURATION ----------------

RAG_ENABLE_GENERAL_CHAT = (
    os.getenv(
        "RAG_ENABLE_GENERAL_CHAT",
        "true"
    ).strip().lower() == "true"
)


# ---------------- SUPPORTED SOURCE TYPES ----------------

COMMUNITY_SOURCE_TYPES = (

    "interview_experience",

    "community_question",

    "community_answer"
)

CAMPUS_SOURCE_TYPES = (

    "university_pdf",

    "university_website"
)

SUPPORTED_SOURCE_TYPES = (

    COMMUNITY_SOURCE_TYPES

    + CAMPUS_SOURCE_TYPES
)


# ---------------- CREATE STORAGE DIRECTORIES ----------------

def initialize_rag_directories() -> None:

    directories = [

        RAG_DATA_DIR,

        RAG_DOCUMENTS_DIR,

        RAG_PROCESSED_DIR,

        RAG_VECTORSTORE_DIR
    ]

    for directory in directories:

        directory.mkdir(
            parents=True,
            exist_ok=True
        )


# ---------------- VALIDATE RAG CONFIGURATION ----------------

def validate_rag_config() -> None:

    if not RAG_COLLECTION_NAME.strip():

        raise ValueError(
            "RAG collection name is required"
        )

    if RAG_CHUNK_SIZE <= 0:

        raise ValueError(
            "RAG chunk size must be positive"
        )

    if RAG_CHUNK_SIZE > 254:

        raise ValueError(
            "RAG chunk size exceeds configured chunk capacity"
        )

    if not 0 <= RAG_CHUNK_OVERLAP < RAG_CHUNK_SIZE:

        raise ValueError(
            "Chunk overlap must be smaller than chunk size"
        )

    if RAG_RETRIEVAL_K <= 0:

        raise ValueError(
            "Retrieval K must be positive"
        )

    if RAG_RETRIEVAL_CANDIDATES < RAG_RETRIEVAL_K:

        raise ValueError(
            "Retrieval candidates cannot be smaller than K"
        )

    if not 0 <= RAG_SIMILARITY_THRESHOLD <= 1:

        raise ValueError(
            "Similarity threshold must be between 0 and 1"
        )

    positive_values = {

        "RAG_MAX_HISTORY_MESSAGES":
            RAG_MAX_HISTORY_MESSAGES,

        "RAG_MAX_QUESTION_LENGTH":
            RAG_MAX_QUESTION_LENGTH,

        "RAG_MAX_CONTEXT_LENGTH":
            RAG_MAX_CONTEXT_LENGTH,

        "RAG_MAX_PDF_SIZE_MB":
            RAG_MAX_PDF_SIZE_MB,

        "RAG_MAX_PDF_PAGES":
            RAG_MAX_PDF_PAGES,

        "RAG_WEB_TIMEOUT_SECONDS":
            RAG_WEB_TIMEOUT_SECONDS,

        "RAG_MAX_WEB_SIZE_MB":
            RAG_MAX_WEB_SIZE_MB,

        "RAG_MAX_WEB_TEXT_LENGTH":
            RAG_MAX_WEB_TEXT_LENGTH
    }

    for name, value in positive_values.items():

        if value <= 0:

            raise ValueError(
                f"{name} must be positive"
            )

    if not RAG_ALLOWED_DOMAINS:

        raise ValueError(
            "At least one allowed website domain is required"
        )


# ---------------- GET RAG CONFIGURATION ----------------

def get_rag_config() -> dict:

    return {

        "collection_name": RAG_COLLECTION_NAME,

        "embedding_model": RAG_EMBEDDING_MODEL,

        "embedding_dimension": RAG_EMBEDDING_DIMENSION,

        "distance_metric": RAG_DISTANCE_METRIC,

        "vectorstore_directory": str(
            RAG_VECTORSTORE_DIR
        ),

        "chunking": {

            "chunk_size": RAG_CHUNK_SIZE,

            "chunk_overlap": RAG_CHUNK_OVERLAP,

            "unit": "estimated_tokens"
        },

        "retrieval": {

            "k": RAG_RETRIEVAL_K,

            "candidates": RAG_RETRIEVAL_CANDIDATES,

            "similarity_threshold":
                RAG_SIMILARITY_THRESHOLD
        },

        "conversation": {

            "max_history_messages":
                RAG_MAX_HISTORY_MESSAGES,

            "max_question_length":
                RAG_MAX_QUESTION_LENGTH,

            "max_context_length":
                RAG_MAX_CONTEXT_LENGTH,

            "general_chat_enabled":
                RAG_ENABLE_GENERAL_CHAT
        },

        "pdf": {

            "max_size_mb": RAG_MAX_PDF_SIZE_MB,

            "max_pages": RAG_MAX_PDF_PAGES
        },

        "website": {

            "timeout_seconds":
                RAG_WEB_TIMEOUT_SECONDS,

            "max_size_mb":
                RAG_MAX_WEB_SIZE_MB,

            "max_text_length":
                RAG_MAX_WEB_TEXT_LENGTH,

            "allowed_domains":
                list(RAG_ALLOWED_DOMAINS)
        },

        "supported_source_types":
            list(SUPPORTED_SOURCE_TYPES)
    }