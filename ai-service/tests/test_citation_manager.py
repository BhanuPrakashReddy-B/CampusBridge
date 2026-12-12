import pytest

from langchain_core.documents import Document

from src.retrieval.retriever import RetrievedDocument

from src.generation.citation_manager import (
    create_citation,
    format_context,
    build_source_url,
    validate_citation_url,
    extract_citation_numbers,
    validate_citations
)


PDF_ID = "507f1f77bcf86cd799439011"
EXPERIENCE_ID = "507f1f77bcf86cd799439012"
QUESTION_ID = "507f1f77bcf86cd799439013"
ANSWER_ID = "507f1f77bcf86cd799439014"


# ---------------- TEST HELPER ----------------

def create_document(
    source_type="university_pdf",
    source_id=PDF_ID,
    content="University examination regulations.",
    chunk_id="chunk-1",
    **metadata
):

    source_group = (
        "campus"
        if source_type.startswith("university")
        else "community"
    )

    document = Document(
        id=chunk_id,
        page_content=content,
        metadata={
            "source_type": source_type,
            "source_id": source_id,
            "source_group": source_group,
            "title": "Test source",
            **metadata
        }
    )

    return RetrievedDocument(
        document=document,
        similarity_score=0.85,
        distance=0.15
    )


# ---------------- PDF CITATIONS ----------------

def test_pdf_citation():

    item = create_document(
        filename="regulations.pdf",
        page_number=4
    )

    citation = create_citation(item, 1)

    assert citation.number == 1
    assert citation.filename == "regulations.pdf"
    assert citation.page == 4


def test_invalid_zero_based_pdf_page():
    item = create_document(page=0)
    citation = create_citation(item, 1)
    assert citation.page is None

def test_pdf_without_page():

    citation = create_citation(
        create_document(),
        1
    )

    assert citation.page is None


# ---------------- WEBSITE CITATIONS ----------------

def test_website_citation():

    item = create_document(
        source_type="university_website",
        url="https://www.sastra.edu/"
    )

    citation = create_citation(item, 1)

    assert citation.url == "https://www.sastra.edu/"


@pytest.mark.parametrize(
    "url",
    [
        "javascript:alert(1)",
        "file:///etc/passwd",
        "http://example.com",
        "https://user:password@example.com",
        "https://example.com:8080",
        "",
        "https://example.com/a b"
    ]
)
def test_invalid_website_url(url):

    assert validate_citation_url(url) is None


# ---------------- COMMUNITY CITATIONS ----------------

def test_experience_citation():

    item = create_document(
        source_type="interview_experience",
        source_id=EXPERIENCE_ID
    )

    citation = create_citation(item, 1)

    assert citation.url == (
        f"/experiences/{EXPERIENCE_ID}"
    )


def test_question_citation():

    item = create_document(
        source_type="community_question",
        source_id=QUESTION_ID
    )

    citation = create_citation(item, 1)

    assert citation.url == (
        f"/questions/{QUESTION_ID}"
    )


def test_answer_citation():

    item = create_document(
        source_type="community_answer",
        source_id=ANSWER_ID,
        question_id=QUESTION_ID
    )

    citation = create_citation(item, 1)

    assert citation.url == (
        f"/questions/{QUESTION_ID}"
        f"#answer-{ANSWER_ID}"
    )


def test_invalid_community_source_id():

    result = build_source_url({
        "source_type": "interview_experience",
        "source_id": "../admin"
    })

    assert result is None


def test_unsupported_source_type():

    item = create_document(
        source_type="private_message"
    )

    with pytest.raises(ValueError):
        create_citation(item, 1)


# ---------------- CONTEXT FORMATTING ----------------

def test_empty_context():

    result = format_context([])

    assert result.context == ""
    assert result.citations == []
    assert result.has_context is False


def test_context_formatting():

    result = format_context([
        create_document(
            filename="regulations.pdf",
            page_number=5
        )
    ])

    assert result.has_context is True
    assert "Citation: [1]" in result.context
    assert "Page: 5" in result.context
    assert "regulations.pdf" in result.context


def test_sequential_citation_numbers():

    documents = [
        create_document(chunk_id="chunk-1"),
        create_document(chunk_id="chunk-2"),
        create_document(chunk_id="chunk-3")
    ]

    result = format_context(documents)

    assert [
        citation.number
        for citation in result.citations
    ] == [1, 2, 3]


def test_duplicate_chunks():

    documents = [
        create_document(chunk_id="same-id"),
        create_document(chunk_id="same-id")
    ]

    result = format_context(documents)

    assert len(result.citations) == 1


def test_context_length_limit():

    documents = [
        create_document(content="a" * 1000)
    ]

    result = format_context(
        documents,
        max_context_length=100
    )

    assert result.has_context is False


def test_empty_document_skipped():

    result = format_context([
        create_document(content=" ")
    ])

    assert result.citations == []


# ---------------- CITATION VALIDATION ----------------

def test_extract_citation_numbers():

    answer = "First claim [1]. Second claim [2]."

    assert extract_citation_numbers(answer) == [1, 2]


def test_duplicate_citation_numbers():

    answer = "First [1]. Second [1]. Third [2]."

    assert extract_citation_numbers(answer) == [1, 2]


def test_valid_citations():

    formatted = format_context([
        create_document()
    ])

    result = validate_citations(
        "Supported answer [1].",
        formatted.citations
    )

    assert result["is_valid"] is True
    assert result["has_citations"] is True
    assert len(result["citations"]) == 1


def test_invalid_citations():

    formatted = format_context([
        create_document()
    ])

    result = validate_citations(
        "Supported [1]. Unsupported [9].",
        formatted.citations
    )

    assert result["is_valid"] is False
    assert result["invalid_numbers"] == [9]


def test_no_citations():

    formatted = format_context([
        create_document()
    ])

    result = validate_citations(
        "Answer without references.",
        formatted.citations
    )

    assert result["is_valid"] is True
    assert result["has_citations"] is False


def test_only_used_citations_returned():

    formatted = format_context([
        create_document(chunk_id="chunk-1"),
        create_document(chunk_id="chunk-2")
    ])

    result = validate_citations(
        "Answer supported by second source [2].",
        formatted.citations
    )

    assert len(result["citations"]) == 1
    assert result["citations"][0].number == 2