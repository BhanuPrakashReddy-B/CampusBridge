import re

from dataclasses import dataclass, asdict
from urllib.parse import urlsplit

from config.rag_config import (
    RAG_MAX_CONTEXT_LENGTH,
    SUPPORTED_SOURCE_TYPES
)

from src.retrieval.retriever import RetrievedDocument


CITATION_PATTERN = re.compile(r"\[(\d{1,6})\]")
OBJECT_ID_PATTERN = re.compile(r"^[a-fA-F0-9]{24}$")


# ---------------- CITATION MODEL ----------------

@dataclass
class Citation:
    number: int
    source_type: str
    source_id: str
    source_group: str
    title: str
    similarity_score: float
    chunk_id: str = ""
    filename: str | None = None
    page: int | None = None
    url: str | None = None

    def to_dict(self) -> dict:
        return {
            key: value
            for key, value in asdict(self).items()
            if value is not None
        }


@dataclass
class FormattedContext:
    context: str
    citations: list[Citation]

    @property
    def has_context(self) -> bool:
        return bool(self.context and self.citations)


# ---------------- VALIDATE WEBSITE URL ----------------

def validate_citation_url(url: str) -> str | None:

    if not isinstance(url, str):
        return None

    if any(character.isspace() for character in url):
        return None

    try:
        parsed = urlsplit(url)

        if parsed.scheme != "https":
            return None

        if not parsed.hostname:
            return None

        if parsed.username or parsed.password:
            return None

        if parsed.port not in (None, 443):
            return None

        return url

    except ValueError:
        return None


# ---------------- VALIDATE SOURCE ID ----------------

def is_valid_object_id(value: str) -> bool:

    return (
        isinstance(value, str)
        and bool(OBJECT_ID_PATTERN.fullmatch(value))
    )


# ---------------- BUILD SOURCE URL ----------------

def build_source_url(metadata: dict) -> str | None:

    source_type = metadata.get("source_type")
    source_id = metadata.get("source_id", "")

    if source_type == "university_website":
        return validate_citation_url(
            metadata.get("url", "")
        )

    if source_type == "interview_experience":

        if is_valid_object_id(source_id):
            return f"/experiences/{source_id}"

    if source_type == "community_question":

        if is_valid_object_id(source_id):
            return f"/questions/{source_id}"

    if source_type == "community_answer":

        question_id = metadata.get("question_id", "")

        if (
            is_valid_object_id(question_id)
            and is_valid_object_id(source_id)
        ):
            return (
                f"/questions/{question_id}"
                f"#answer-{source_id}"
            )

    return None


# ---------------- CREATE CITATION ----------------

def create_citation(
    item: RetrievedDocument,
    number: int
) -> Citation:

    document = item.document
    metadata = document.metadata

    source_type = metadata.get("source_type", "")

    if source_type not in SUPPORTED_SOURCE_TYPES:
        raise ValueError("Unsupported citation source type")

    source_id = str(metadata.get("source_id", ""))

    if not source_id:
        raise ValueError("Missing citation source ID")

    title = str(
        metadata.get("title")
        or metadata.get("filename")
        or "Knowledge source"
    )[:300]

    filename = None
    page = None

    if source_type == "university_pdf":

        filename = metadata.get("filename")

        # Prefer explicitly numbered, one-based PDF pages.
        page_number = metadata.get("page_number")

        if type(page_number) is int and page_number >= 1:
            page = page_number

        else:
            page_index = metadata.get("page")

            # CampusBridge PDF loader stores one-based page numbers.
            if type(page_index) is int and page_index >= 1:
                page = page_index

    return Citation(
        number=number,
        source_type=source_type,
        source_id=source_id,
        source_group=metadata.get("source_group", ""),
        title=title,
        similarity_score=round(item.similarity_score, 4),
        chunk_id=document.id or "",
        filename=filename,
        page=page,
        url=build_source_url(metadata)
    )


# ---------------- FORMAT SINGLE EXCERPT ----------------

def format_excerpt(
    item: RetrievedDocument,
    citation: Citation
) -> str:

    sections = [
        f"Citation: [{citation.number}]",
        f"Source type: {citation.source_type}",
        f"Source group: {citation.source_group}",
        f"Title: {citation.title}"
    ]

    if citation.filename:
        sections.append(
            f"Filename: {citation.filename}"
        )

    if citation.page is not None:
        sections.append(
            f"Page: {citation.page}"
        )

    if citation.url:
        sections.append(
            f"Source URL: {citation.url}"
        )

    sections.append(
        f"Content:\n{item.document.page_content}"
    )

    return "\n".join(sections)


# ---------------- FORMAT RETRIEVED CONTEXT ----------------

def format_context(
    documents: list[RetrievedDocument],
    max_context_length: int = RAG_MAX_CONTEXT_LENGTH
) -> FormattedContext:

    if max_context_length <= 0:
        raise ValueError("Invalid context length")

    excerpts = []
    citations = []
    seen_chunks = set()
    context_length = 0

    separator = "\n\n---\n\n"

    for item in documents:

        document = item.document

        if not document.page_content.strip():
            continue

        if document.id and document.id in seen_chunks:
            continue

        citation = create_citation(
            item,
            number=len(citations) + 1
        )

        excerpt = format_excerpt(
            item,
            citation
        )

        required_length = len(excerpt)

        if excerpts:
            required_length += len(separator)

        if context_length + required_length > max_context_length:
            continue

        excerpts.append(excerpt)
        citations.append(citation)

        context_length += required_length

        if document.id:
            seen_chunks.add(document.id)

    return FormattedContext(
        context=separator.join(excerpts),
        citations=citations
    )


# ---------------- EXTRACT CITATION NUMBERS ----------------

def extract_citation_numbers(answer: str) -> list[int]:

    numbers = [
        int(number)
        for number in CITATION_PATTERN.findall(answer)
    ]

    return list(dict.fromkeys(numbers))


# ---------------- VALIDATE ANSWER CITATIONS ----------------

def validate_citations(
    answer: str,
    citations: list[Citation]
) -> dict:

    available = {
        citation.number: citation
        for citation in citations
    }

    referenced_numbers = extract_citation_numbers(answer)

    valid_numbers = [
        number
        for number in referenced_numbers
        if number in available
    ]

    invalid_numbers = [
        number
        for number in referenced_numbers
        if number not in available
    ]

    used_citations = [
        available[number]
        for number in valid_numbers
    ]

    return {
        "is_valid": not bool(invalid_numbers),
        "has_citations": bool(valid_numbers),
        "valid_numbers": valid_numbers,
        "invalid_numbers": invalid_numbers,
        "citations": used_citations
    }