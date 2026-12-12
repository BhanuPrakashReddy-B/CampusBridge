from io import BytesIO
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from langchain_core.documents import Document

from config.rag_config import (
    RAG_MAX_PDF_SIZE,
    RAG_MAX_PDF_SIZE_MB,
    RAG_MAX_PDF_PAGES
)

from src.ingestion.document_manager import (
    compute_bytes_hash,
    build_campus_metadata
)


MAX_EXTRACTED_CHARACTERS = 2000000


# ---------------- VALIDATE PDF ----------------

def validate_pdf(
    file_bytes: bytes,
    filename: str
) -> None:

    if Path(filename).suffix.lower() != ".pdf":
        raise ValueError("Only PDF documents are supported")

    if not file_bytes:
        raise ValueError("PDF document is empty")

    if len(file_bytes) > RAG_MAX_PDF_SIZE:
        raise ValueError(
            f"PDF cannot exceed {RAG_MAX_PDF_SIZE_MB} MB"
        )

    if not file_bytes.startswith(b"%PDF-"):
        raise ValueError("Invalid PDF file signature")


# ---------------- READ PDF ----------------

def read_pdf(file_bytes: bytes) -> PdfReader:

    try:
        reader = PdfReader(BytesIO(file_bytes))

        if reader.is_encrypted:
            raise ValueError(
                "Encrypted PDF documents are not supported"
            )

        page_count = len(reader.pages)

        if page_count == 0:
            raise ValueError("PDF contains no pages")

        if page_count > RAG_MAX_PDF_PAGES:
            raise ValueError(
                f"PDF cannot exceed {RAG_MAX_PDF_PAGES} pages"
            )

        return reader

    except PdfReadError as error:
        raise ValueError(
            "Unable to read PDF. The file may be corrupted"
        ) from error


# ---------------- LOAD UNIVERSITY PDF ----------------

def load_university_pdf(
    file_bytes: bytes,
    filename: str,
    source_id: str,
    title: str | None = None
) -> dict:

    filename = Path(
        filename.replace("\\", "/")
    ).name

    validate_pdf(file_bytes, filename)

    reader = read_pdf(file_bytes)

    title = title if title is not None else Path(filename).stem

    content_hash = compute_bytes_hash(file_bytes)

    metadata = build_campus_metadata(
        source_id=source_id,
        source_type="university_pdf",
        title=title,
        content_hash=content_hash
    )

    documents = []
    empty_pages = []
    character_count = 0

    for page_number, page in enumerate(
        reader.pages,
        start=1
    ):

        try:
            text = page.extract_text() or ""

        except Exception as error:
            raise ValueError(
                f"Unable to extract text from page {page_number}"
            ) from error

        text = text.strip()

        if not text:
            empty_pages.append(page_number)
            continue

        character_count += len(text)

        if character_count > MAX_EXTRACTED_CHARACTERS:
            raise ValueError(
                "PDF extracted text exceeds maximum length"
            )

        page_metadata = {
            **metadata,
            "filename": filename,
            "page": page_number,
            "total_pages": len(reader.pages)
        }

        document = Document(
            page_content=text,
            metadata=page_metadata
        )

        documents.append(document)

    if not documents:
        raise ValueError(
            "PDF contains no readable text. "
            "Scanned documents require OCR"
        )

    return {
        "source_id": metadata["source_id"],
        "source_type": "university_pdf",
        "title": metadata["title"],
        "filename": filename,
        "content_hash": content_hash,
        "file_size": len(file_bytes),
        "page_count": len(reader.pages),
        "readable_pages": len(documents),
        "empty_pages": empty_pages,
        "character_count": character_count,
        "documents": documents
    }


# ---------------- LOAD PDF FROM LOCAL PATH ----------------

def load_pdf_from_path(
    file_path: str | Path,
    source_id: str,
    title: str | None = None
) -> dict:

    file_path = Path(file_path)

    if not file_path.is_file():
        raise ValueError("PDF file does not exist")

    if file_path.stat().st_size > RAG_MAX_PDF_SIZE:
        raise ValueError(
            f"PDF cannot exceed {RAG_MAX_PDF_SIZE_MB} MB"
        )

    with file_path.open("rb") as file:
        file_bytes = file.read(RAG_MAX_PDF_SIZE + 1)

    return load_university_pdf(
        file_bytes=file_bytes,
        filename=file_path.name,
        source_id=source_id,
        title=title
    )