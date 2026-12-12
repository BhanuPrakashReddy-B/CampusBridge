import pytest

from unittest.mock import patch

from langchain_core.documents import Document

from src.vectorstore.indexer import KnowledgeIndexer

from test_vectorstore import (
    store,
    embeddings
)


MODULE = "src.vectorstore.indexer"

SOURCE_ID = "507f1f77bcf86cd799439011"

OTHER_ID = "507f1f77bcf86cd799439012"


# ---------------- TEST FIXTURES ----------------

@pytest.fixture
def indexer(store):

    return KnowledgeIndexer(store)


@pytest.fixture
def experience():

    return {
        "source_type": "interview_experience",
        "source_id": SOURCE_ID,
        "title": "Fidelity Interview Experience",
        "company": "Fidelity",
        "job_role": "Software Engineer Intern",
        "description": "The interview focused on DSA and SQL.",
        "rounds": [],
        "tags": ["DSA", "SQL"]
    }


@pytest.fixture
def pdf_data():

    document = Document(
        page_content="University academic regulations.",
        metadata={
            "source_type": "university_pdf",
            "source_id": SOURCE_ID,
            "source_group": "campus",
            "title": "Academic Regulations",
            "page": 1,
            "filename": "regulations.pdf"
        }
    )

    return {
        "source_type": "university_pdf",
        "source_id": SOURCE_ID,
        "title": "Academic Regulations",
        "filename": "regulations.pdf",
        "content_hash": "a" * 64,
        "file_size": 1000,
        "page_count": 1,
        "readable_pages": 1,
        "empty_pages": [],
        "character_count": 32,
        "documents": [document]
    }


@pytest.fixture
def website_data():

    document = Document(
        page_content="University admission information.",
        metadata={
            "source_type": "university_website",
            "source_id": SOURCE_ID,
            "source_group": "campus",
            "title": "Admissions",
            "url": "https://www.sastra.edu/"
        }
    )

    return {
        "source_type": "university_website",
        "source_id": SOURCE_ID,
        "title": "Admissions",
        "url": "https://www.sastra.edu/",
        "content_hash": "b" * 64,
        "character_count": 33,
        "documents": [document]
    }


# ---------------- COMMUNITY INDEXING ----------------

def test_index_community_record(indexer, experience):

    result = indexer.index_community_record(
        experience
    )

    assert result["success"] is True
    assert result["added"] > 0
    assert result["source_id"] == SOURCE_ID


def test_duplicate_community_record(indexer, experience):

    indexer.index_community_record(experience)

    result = indexer.index_community_record(
        experience
    )

    assert result["added"] == 0
    assert result["deleted"] == 0
    assert result["retained"] > 0


def test_update_community_record(indexer, experience):

    indexer.index_community_record(experience)

    experience["description"] = (
        "Updated interview experience about system design."
    )

    result = indexer.index_community_record(
        experience
    )

    assert result["added"] > 0
    assert result["deleted"] > 0


def test_invalid_community_record(indexer):

    with pytest.raises(ValueError):

        indexer.index_community_record({
            "source_type": "private_message"
        })


# ---------------- BATCH INDEXING ----------------

def test_index_community_batch(indexer, experience):

    second = {
        **experience,
        "source_id": OTHER_ID,
        "title": "Another Interview Experience"
    }

    result = indexer.index_community_batch([
        experience,
        second
    ])

    assert result["success"] is True
    assert result["processed"] == 2
    assert result["failed"] == 0
    assert result["total_added"] > 0


def test_batch_partial_failure(indexer, experience):

    result = indexer.index_community_batch([
        experience,
        {"source_type": "invalid"}
    ])

    assert result["success"] is False
    assert result["processed"] == 1
    assert result["failed"] == 1


def test_duplicate_batch_source(indexer, experience):

    result = indexer.index_community_batch([
        experience,
        experience.copy()
    ])

    assert result["processed"] == 1
    assert result["failed"] == 1


def test_empty_batch(indexer):

    result = indexer.index_community_batch([])

    assert result["success"] is True
    assert result["processed"] == 0
    assert result["failed"] == 0


def test_excessive_batch(indexer, experience):

    with pytest.raises(ValueError):

        indexer.index_community_batch(
            [experience] * 101
        )


def test_invalid_batch(indexer):

    with pytest.raises(ValueError):

        indexer.index_community_batch("invalid")


# ---------------- PDF INDEXING ----------------

def test_index_pdf(indexer, pdf_data):

    with patch(
        f"{MODULE}.load_university_pdf",
        return_value=pdf_data
    ):

        result = indexer.index_pdf(
            b"%PDF-example",
            "regulations.pdf",
            SOURCE_ID
        )

    assert result["success"] is True
    assert result["page_count"] == 1
    assert result["added"] > 0
    assert result["content_hash"] == "a" * 64


def test_reindex_pdf(indexer, pdf_data):

    with patch(
        f"{MODULE}.load_university_pdf",
        return_value=pdf_data
    ):

        indexer.index_pdf(
            b"%PDF-example",
            "regulations.pdf",
            SOURCE_ID
        )

        result = indexer.index_pdf(
            b"%PDF-example",
            "regulations.pdf",
            SOURCE_ID
        )

    assert result["added"] == 0
    assert result["retained"] > 0


# ---------------- WEBSITE INDEXING ----------------

def test_index_website(indexer, website_data):

    with patch(
        f"{MODULE}.load_university_website",
        return_value=website_data
    ):

        result = indexer.index_website(
            "https://www.sastra.edu/",
            SOURCE_ID
        )

    assert result["success"] is True
    assert result["added"] > 0
    assert result["content_hash"] == "b" * 64


def test_refresh_website(indexer, website_data):

    with patch(
        f"{MODULE}.load_university_website",
        return_value=website_data
    ):

        indexer.index_website(
            "https://www.sastra.edu/",
            SOURCE_ID
        )

        website_data["documents"][0].page_content = (
            "Updated university admission information."
        )

        website_data["content_hash"] = "c" * 64

        result = indexer.index_website(
            "https://www.sastra.edu/",
            SOURCE_ID
        )

    assert result["added"] > 0
    assert result["deleted"] > 0


# ---------------- SOURCE REMOVAL ----------------

def test_remove_source(indexer, experience):

    indexer.index_community_record(experience)

    result = indexer.remove_source(
        "interview_experience",
        SOURCE_ID
    )

    assert result["success"] is True
    assert result["deleted_chunks"] > 0
    assert indexer.store.count() == 0


def test_get_statistics(indexer, experience):

    indexer.index_community_record(experience)

    result = indexer.get_statistics()

    assert result["total_sources"] == 1
    assert result["total_chunks"] > 0