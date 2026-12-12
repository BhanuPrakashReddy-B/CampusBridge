from io import BytesIO
from unittest.mock import MagicMock, patch

import pytest

from pypdf import PdfWriter
from langchain_core.documents import Document

from src.ingestion.document_manager import (
    compute_bytes_hash,
    compute_text_hash
)

from src.ingestion.pdf_loader import (
    validate_pdf,
    read_pdf,
    load_university_pdf,
    load_pdf_from_path
)


MODULE = "src.ingestion.pdf_loader"

SOURCE_ID = "507f1f77bcf86cd799439011"


# ---------------- TEST FIXTURES ----------------

@pytest.fixture
def pdf_bytes():

    writer = PdfWriter()

    writer.add_blank_page(
        width=595,
        height=842
    )

    buffer = BytesIO()

    writer.write(buffer)

    return buffer.getvalue()


@pytest.fixture
def mock_reader():

    reader = MagicMock()

    reader.is_encrypted = False

    page1 = MagicMock()
    page1.extract_text.return_value = (
        "University academic regulations"
    )

    page2 = MagicMock()
    page2.extract_text.return_value = (
        "Attendance and examination rules"
    )

    reader.pages = [page1, page2]

    return reader


# ---------------- HASHING TESTS ----------------

def test_identical_content_hash():

    assert compute_bytes_hash(b"hello") == (
        compute_bytes_hash(b"hello")
    )


def test_different_content_hash():

    assert compute_bytes_hash(b"hello") != (
        compute_bytes_hash(b"world")
    )


def test_text_hash():

    result = compute_text_hash("University")

    assert len(result) == 64


# ---------------- PDF VALIDATION ----------------

def test_valid_pdf(pdf_bytes):

    validate_pdf(pdf_bytes, "document.pdf")


def test_invalid_extension(pdf_bytes):

    with pytest.raises(ValueError):
        validate_pdf(pdf_bytes, "document.txt")


def test_empty_pdf():

    with pytest.raises(ValueError):
        validate_pdf(b"", "document.pdf")


def test_invalid_signature():

    with pytest.raises(ValueError):
        validate_pdf(b"invalid content", "document.pdf")


def test_large_pdf(pdf_bytes):

    with patch(f"{MODULE}.RAG_MAX_PDF_SIZE", 10):

        with pytest.raises(ValueError):
            validate_pdf(pdf_bytes, "document.pdf")


# ---------------- PDF READING ----------------

def test_read_pdf(pdf_bytes):

    reader = read_pdf(pdf_bytes)

    assert len(reader.pages) == 1


def test_corrupted_pdf():

    with pytest.raises(ValueError):
        read_pdf(b"%PDF-invalid")


def test_encrypted_pdf():

    writer = PdfWriter()

    writer.add_blank_page(
        width=595,
        height=842
    )

    writer.encrypt("test-password")

    buffer = BytesIO()

    writer.write(buffer)

    with pytest.raises(ValueError, match="Encrypted"):
        read_pdf(buffer.getvalue())


def test_excessive_pages(pdf_bytes):

    with patch(f"{MODULE}.RAG_MAX_PDF_PAGES", 0):

        with pytest.raises(ValueError):
            read_pdf(pdf_bytes)


# ---------------- DOCUMENT LOADING ----------------

def test_load_university_pdf(
    pdf_bytes,
    mock_reader
):

    with patch(
        f"{MODULE}.read_pdf",
        return_value=mock_reader
    ):

        result = load_university_pdf(
            pdf_bytes,
            "regulations.pdf",
            SOURCE_ID
        )

    assert result["page_count"] == 2

    assert result["readable_pages"] == 2

    assert len(result["documents"]) == 2

    assert all(
        isinstance(document, Document)
        for document in result["documents"]
    )


def test_pdf_metadata(
    pdf_bytes,
    mock_reader
):

    with patch(
        f"{MODULE}.read_pdf",
        return_value=mock_reader
    ):

        result = load_university_pdf(
            pdf_bytes,
            "regulations.pdf",
            SOURCE_ID,
            "Academic Regulations"
        )

    metadata = result["documents"][0].metadata

    assert metadata["source_id"] == SOURCE_ID

    assert metadata["source_type"] == "university_pdf"

    assert metadata["source_group"] == "campus"

    assert metadata["title"] == "Academic Regulations"

    assert metadata["page"] == 1

    assert metadata["total_pages"] == 2


def test_empty_page_handling(
    pdf_bytes,
    mock_reader
):

    mock_reader.pages[1].extract_text.return_value = ""

    with patch(
        f"{MODULE}.read_pdf",
        return_value=mock_reader
    ):

        result = load_university_pdf(
            pdf_bytes,
            "document.pdf",
            SOURCE_ID
        )

    assert result["readable_pages"] == 1

    assert result["empty_pages"] == [2]


def test_pdf_without_readable_text(pdf_bytes):

    with pytest.raises(ValueError, match="no readable text"):

        load_university_pdf(
            pdf_bytes,
            "blank.pdf",
            SOURCE_ID
        )


def test_invalid_source_id(
    pdf_bytes,
    mock_reader
):

    with patch(
        f"{MODULE}.read_pdf",
        return_value=mock_reader
    ):

        with pytest.raises(ValueError):

            load_university_pdf(
                pdf_bytes,
                "document.pdf",
                "invalid-id"
            )


def test_extracted_text_limit(
    pdf_bytes,
    mock_reader
):

    with (
        patch(
            f"{MODULE}.read_pdf",
            return_value=mock_reader
        ),
        patch(
            f"{MODULE}.MAX_EXTRACTED_CHARACTERS",
            10
        )
    ):

        with pytest.raises(ValueError, match="maximum length"):

            load_university_pdf(
                pdf_bytes,
                "document.pdf",
                SOURCE_ID
            )


def test_page_extraction_failure(
    pdf_bytes,
    mock_reader
):

    mock_reader.pages[0].extract_text.side_effect = (
        RuntimeError("Extraction failed")
    )

    with patch(
        f"{MODULE}.read_pdf",
        return_value=mock_reader
    ):

        with pytest.raises(ValueError, match="page 1"):

            load_university_pdf(
                pdf_bytes,
                "document.pdf",
                SOURCE_ID
            )


def test_missing_pdf_file():

    with pytest.raises(ValueError):

        load_pdf_from_path(
            "nonexistent.pdf",
            SOURCE_ID
        )


def test_load_pdf_from_path(
    tmp_path,
    pdf_bytes,
    mock_reader
):

    file_path = tmp_path / "regulations.pdf"

    file_path.write_bytes(pdf_bytes)

    with patch(
        f"{MODULE}.read_pdf",
        return_value=mock_reader
    ):

        result = load_pdf_from_path(
            file_path,
            SOURCE_ID
        )

    assert result["filename"] == "regulations.pdf"

    assert result["readable_pages"] == 2