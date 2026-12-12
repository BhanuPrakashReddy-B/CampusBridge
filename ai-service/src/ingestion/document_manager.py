import hashlib
from datetime import datetime, timezone

from config.rag_config import CAMPUS_SOURCE_TYPES
from src.ingestion.community_loader import validate_source_id


# ---------------- GENERATE CONTENT HASH ----------------

def compute_bytes_hash(content: bytes) -> str:

    return hashlib.sha256(content).hexdigest()


def compute_text_hash(content: str) -> str:

    return compute_bytes_hash(
        content.encode("utf-8")
    )


# ---------------- GET CURRENT TIMESTAMP ----------------

def get_timestamp() -> str:

    return datetime.now(timezone.utc).isoformat()


# ---------------- VALIDATE DOCUMENT TITLE ----------------

def validate_title(title: str) -> str:

    if not isinstance(title, str) or not title.strip():
        raise ValueError("Document title is required")

    title = title.strip()

    if len(title) > 300:
        raise ValueError("Document title is too long")

    return title


# ---------------- BUILD CAMPUS METADATA ----------------

def build_campus_metadata(
    source_id: str,
    source_type: str,
    title: str,
    content_hash: str
) -> dict:

    source_id = validate_source_id(source_id)

    title = validate_title(title)

    if source_type not in CAMPUS_SOURCE_TYPES:
        raise ValueError("Unsupported campus source type")

    return {
        "source_id": source_id,
        "source_type": source_type,
        "source_group": "campus",
        "title": title,
        "content_hash": content_hash,
        "indexed_at": get_timestamp()
    }