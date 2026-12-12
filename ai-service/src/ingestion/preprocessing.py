import re
import math
import unicodedata

from langchain_core.documents import Document

from config.rag_config import (
    SUPPORTED_SOURCE_TYPES,
    COMMUNITY_SOURCE_TYPES
)

from src.ingestion.community_loader import validate_source_id


# ---------------- CLEAN DOCUMENT TEXT ----------------

def clean_text(text: str) -> str:

    if not isinstance(text, str):
        raise ValueError("Document content must be a string")

    text = unicodedata.normalize("NFKC", text)

    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Remove invisible characters
    text = re.sub(
        r"[\u200b\u200c\u200d\u2060\ufeff]",
        "",
        text
    )

    # Remove unwanted control characters
    text = re.sub(
        r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]",
        "",
        text
    )

    # Normalize horizontal whitespace
    text = re.sub(r"[ \t]+", " ", text)

    lines = [
        line.strip()
        for line in text.split("\n")
    ]

    text = "\n".join(lines)

    # Preserve paragraph boundaries
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


# ---------------- VALIDATE DOCUMENT METADATA ----------------

def validate_metadata(metadata: dict) -> None:

    if not isinstance(metadata, dict):
        raise ValueError("Document metadata must be a dictionary")

    source_type = metadata.get("source_type")

    if source_type not in SUPPORTED_SOURCE_TYPES:
        raise ValueError("Unsupported document source type")

    validate_source_id(
        metadata.get("source_id")
    )

    title = metadata.get("title")

    if not isinstance(title, str) or not title.strip():
        raise ValueError("Document title is required")

    expected_group = (
        "community"
        if source_type in COMMUNITY_SOURCE_TYPES
        else "campus"
    )

    if metadata.get("source_group") != expected_group:
        raise ValueError("Invalid document source group")

    if source_type == "university_pdf":

        page = metadata.get("page")

        if type(page) is not int or page < 1:
            raise ValueError("Invalid PDF page number")

    if source_type == "university_website":

        url = metadata.get("url")

        if not isinstance(url, str) or not url.startswith("https://"):
            raise ValueError("Invalid website metadata URL")


# ---------------- SANITIZE METADATA ----------------

def sanitize_metadata(metadata: dict) -> dict:

    sanitized = {}

    for key, value in metadata.items():

        if not isinstance(key, str) or not key.strip():
            continue

        if isinstance(value, str):

            sanitized[key] = value.strip()

        elif isinstance(value, (bool, int)):

            sanitized[key] = value

        elif isinstance(value, float):

            if math.isfinite(value):
                sanitized[key] = value

    return sanitized


# ---------------- GET TEXT STATISTICS ----------------

def get_text_statistics(text: str) -> dict:

    return {
        "character_count": len(text),
        "word_count": len(text.split()),
        "line_count": len(text.splitlines())
    }


# ---------------- PREPROCESS SINGLE DOCUMENT ----------------

def preprocess_document(
    document: Document
) -> Document | None:

    if not isinstance(document, Document):
        raise ValueError("Expected a LangChain Document")

    validate_metadata(document.metadata)

    cleaned_text = clean_text(
        document.page_content
    )

    if not cleaned_text:
        return None

    metadata = sanitize_metadata(
        document.metadata
    )

    metadata["source_id"] = validate_source_id(
        metadata["source_id"]
    )

    metadata.update(
        get_text_statistics(cleaned_text)
    )

    return Document(
        page_content=cleaned_text,
        metadata=metadata
    )


# ---------------- PREPROCESS DOCUMENT BATCH ----------------

def preprocess_documents(
    documents: list[Document]
) -> list[Document]:

    if not isinstance(documents, list):
        raise ValueError("Documents must be a list")

    processed_documents = []

    for document in documents:

        processed = preprocess_document(document)

        if processed is not None:
            processed_documents.append(processed)

    return processed_documents