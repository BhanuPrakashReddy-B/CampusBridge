import pytest

from langchain_core.documents import Document

from src.ingestion.preprocessing import (
    clean_text,
    sanitize_metadata,
    validate_metadata,
    get_text_statistics,
    preprocess_document,
    preprocess_documents
)


SOURCE_ID = "507f1f77bcf86cd799439011"


@pytest.fixture
def document():

    return Document(
        page_content="  Academic   Regulations\n\n\nAttendance rules. ",
        metadata={
            "source_id": SOURCE_ID,
            "source_type": "university_pdf",
            "source_group": "campus",
            "title": "Academic Regulations",
            "page": 1
        }
    )


def test_whitespace_normalization():

    assert clean_text(
        "  Hello    World  "
    ) == "Hello World"


def test_paragraph_preservation():

    assert clean_text(
        "First\n\n\n\nSecond"
    ) == "First\n\nSecond"


def test_unicode_normalization():

    assert clean_text("Ｐｙｔｈｏｎ") == "Python"


def test_invisible_character_removal():

    assert clean_text(
        "Py\u200bthon"
    ) == "Python"


def test_control_character_removal():

    assert clean_text(
        "Hello\x00 World"
    ) == "Hello World"


def test_technical_terms_preserved():

    text = "C++, C#, Node.js, CI/CD, scikit-learn"

    assert clean_text(text) == text


def test_negation_preserved():

    text = "Students are not allowed to cheat."

    assert clean_text(text) == text


def test_invalid_text():

    with pytest.raises(ValueError):
        clean_text(None)


def test_valid_metadata(document):

    validate_metadata(document.metadata)


def test_invalid_source_type(document):

    document.metadata["source_type"] = "private_message"

    with pytest.raises(ValueError):
        validate_metadata(document.metadata)


def test_invalid_source_group(document):

    document.metadata["source_group"] = "community"

    with pytest.raises(ValueError):
        validate_metadata(document.metadata)


def test_invalid_pdf_page(document):

    document.metadata["page"] = 0

    with pytest.raises(ValueError):
        validate_metadata(document.metadata)


def test_invalid_source_id(document):

    document.metadata["source_id"] = "invalid"

    with pytest.raises(ValueError):
        validate_metadata(document.metadata)


def test_sanitize_metadata():

    result = sanitize_metadata({
        "title": " Test ",
        "page": 1,
        "accepted": True,
        "score": 0.75,
        "invalid": None,
        "nested": {"value": 1},
        "tags": ["Python", "SQL"],
        "nan": float("nan")
    })

    assert result == {
        "title": "Test",
        "page": 1,
        "accepted": True,
        "score": 0.75
    }


def test_text_statistics():

    result = get_text_statistics(
        "Hello World\nPython"
    )

    assert result["word_count"] == 3

    assert result["line_count"] == 2

    assert result["character_count"] == 18


def test_preprocess_document(document):

    result = preprocess_document(document)

    assert result.page_content == (
        "Academic Regulations\n\nAttendance rules."
    )

    assert result.metadata["source_id"] == SOURCE_ID

    assert result.metadata["page"] == 1

    assert result.metadata["word_count"] == 4


def test_empty_document(document):

    document.page_content = "   "

    assert preprocess_document(document) is None


def test_original_document_unchanged(document):

    original_text = document.page_content

    original_metadata = document.metadata.copy()

    preprocess_document(document)

    assert document.page_content == original_text

    assert document.metadata == original_metadata


def test_preprocess_batch(document):

    empty_document = Document(
        page_content=" ",
        metadata=document.metadata.copy()
    )

    result = preprocess_documents([
        document,
        empty_document
    ])

    assert len(result) == 1


def test_empty_batch():

    assert preprocess_documents([]) == []