from io import BytesIO
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from config.config import (
    MAX_RESUME_SIZE,
    MAX_RESUME_SIZE_MB,
    MAX_RESUME_PAGES
)


# ---------------- PDF VALIDATION ----------------

def validate_pdf(file_bytes: bytes, filename: str) -> None:

    if Path(filename).suffix.lower() != ".pdf":
        raise ValueError("Only PDF files are supported")

    if not file_bytes:
        raise ValueError("Uploaded PDF is empty")

    if len(file_bytes) > MAX_RESUME_SIZE:
        raise ValueError(
            f"Resume size cannot exceed {MAX_RESUME_SIZE_MB} MB"
        )

    if not file_bytes.startswith(b"%PDF-"):
        raise ValueError("Invalid PDF file")


# ---------------- READ PDF ----------------

def read_pdf(file_bytes: bytes) -> PdfReader:

    try:
        reader = PdfReader(BytesIO(file_bytes))

        if reader.is_encrypted:
            raise ValueError(
                "Password-protected PDFs are not supported"
            )

        page_count = len(reader.pages)

        if page_count == 0:
            raise ValueError("PDF does not contain any pages")

        if page_count > MAX_RESUME_PAGES:
            raise ValueError(
                f"Resume cannot exceed {MAX_RESUME_PAGES} pages"
            )

        return reader

    except PdfReadError as error:
        raise ValueError(
            "Unable to read PDF. The file may be corrupted"
        ) from error


# ---------------- EXTRACT PDF TEXT ----------------

def extract_pdf_text(
    file_bytes: bytes,
    filename: str
) -> dict:

    validate_pdf(file_bytes, filename)

    reader = read_pdf(file_bytes)

    pages = []
    extracted_text = []
    empty_pages = []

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

        pages.append({
            "page_number": page_number,
            "text": text
        })

        extracted_text.append(text)

    full_text = "\n\n".join(extracted_text).strip()

    if not full_text:
        raise ValueError(
            "No readable text found. "
            "Scanned or image-based PDFs are not supported"
        )

    return {
        "filename": Path(filename).name,
        "page_count": len(reader.pages),
        "file_size": len(file_bytes),
        "character_count": len(full_text),
        "empty_pages": empty_pages,
        "pages": pages,
        "text": full_text
    }


# ---------------- LOAD LOCAL PDF ----------------

def load_pdf(file_path: str | Path) -> dict:

    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError(
            f"PDF file not found: {path}"
        )

    if path.stat().st_size > MAX_RESUME_SIZE:
        raise ValueError(
            f"Resume size cannot exceed {MAX_RESUME_SIZE_MB} MB"
        )

    with path.open("rb") as file:
        file_bytes = file.read(MAX_RESUME_SIZE + 1)

    return extract_pdf_text(
        file_bytes,
        path.name
    )