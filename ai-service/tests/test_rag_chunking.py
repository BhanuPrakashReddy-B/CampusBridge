import pytest

from langchain_core.documents import Document

from src.chunking.text_splitter import (
    count_tokens,
    validate_chunk_config,
    create_text_splitter,
    generate_chunk_id,
    enforce_token_limit,
    split_documents,
    get_chunk_statistics
)


SOURCE_ID = "507f1f77bcf86cd799439011"


@pytest.fixture
def document():

    return Document(
        page_content=(
            "University academic regulations describe "
            "attendance requirements and examination rules. "
        ) * 100,
        metadata={
            "source_id": SOURCE_ID,
            "source_type": "university_pdf",
            "source_group": "campus",
            "title": "Academic Regulations",
            "page": 1
        }
    )


@pytest.fixture
def chunks(document):

    return split_documents(
        [document],
        chunk_size=100,
        chunk_overlap=20
    )


def test_count_tokens():

    assert count_tokens("Machine Learning") > 0


def test_empty_token_count():

    assert count_tokens("") == 0


def test_valid_chunk_configuration():

    validate_chunk_config(200, 30)


def test_invalid_chunk_size():

    with pytest.raises(ValueError):
        validate_chunk_config(0, 0)


def test_invalid_chunk_overlap():

    with pytest.raises(ValueError):
        validate_chunk_config(100, 100)


def test_excessive_chunk_size():

    with pytest.raises(ValueError):
        validate_chunk_config(500, 30)


def test_create_splitter():

    splitter = create_text_splitter(100, 20)

    assert splitter is not None


def test_split_long_document(chunks):

    assert len(chunks) > 1


def test_chunk_token_limit(chunks):

    assert all(
        count_tokens(chunk.page_content) <= 100
        for chunk in chunks
    )


def test_chunk_metadata_preserved(chunks):

    for chunk in chunks:

        assert chunk.metadata["source_id"] == SOURCE_ID

        assert chunk.metadata["source_type"] == (
            "university_pdf"
        )

        assert chunk.metadata["page"] == 1

        assert chunk.metadata["title"] == (
            "Academic Regulations"
        )


def test_chunk_indexes(chunks):

    indexes = [
        chunk.metadata["chunk_index"]
        for chunk in chunks
    ]

    assert indexes == list(range(len(chunks)))


def test_chunk_total(chunks):

    assert all(
        chunk.metadata["total_chunks"] == len(chunks)
        for chunk in chunks
    )


def test_unique_chunk_ids(chunks):

    ids = [chunk.id for chunk in chunks]

    assert len(ids) == len(set(ids))


def test_chunk_id_length(chunks):

    assert all(
        len(chunk.id) == 64
        for chunk in chunks
    )


def test_stable_chunk_ids(document):

    first = split_documents(
        [document],
        100,
        20
    )

    second = split_documents(
        [document],
        100,
        20
    )

    assert [chunk.id for chunk in first] == [
        chunk.id for chunk in second
    ]


def test_content_change_changes_id(chunks):

    chunk = chunks[0]

    old_id = generate_chunk_id(chunk)

    chunk.page_content += " Updated content."

    assert generate_chunk_id(chunk) != old_id


def test_different_pages_have_different_ids(chunks):

    chunk = chunks[0]

    old_id = generate_chunk_id(chunk)

    chunk.metadata["page"] = 2

    assert generate_chunk_id(chunk) != old_id


def test_timestamp_does_not_change_id(chunks):

    chunk = chunks[0]

    old_id = generate_chunk_id(chunk)

    chunk.metadata["indexed_at"] = "new-timestamp"

    assert generate_chunk_id(chunk) == old_id


def test_duplicate_documents(document):

    single = split_documents(
        [document],
        100,
        20
    )

    duplicate = split_documents(
        [document, document],
        100,
        20
    )

    assert len(single) == len(duplicate)


def test_enforce_token_limit():

    text = "Python programming language. " * 100

    chunks = enforce_token_limit(
        text,
        50
    )

    assert len(chunks) > 1

    assert all(
        count_tokens(chunk) <= 50
        for chunk in chunks
    )


def test_empty_document_batch():

    assert split_documents([]) == []


def test_chunk_statistics(chunks):

    result = get_chunk_statistics(chunks)

    assert result["total_chunks"] == len(chunks)

    assert result["total_sources"] == 1

    assert result["max_tokens"] <= 100

    assert result["total_tokens"] > 0

    assert result["source_distribution"] == {
        "university_pdf": len(chunks)
    }


def test_empty_chunk_statistics():

    result = get_chunk_statistics([])

    assert result["total_chunks"] == 0

    assert result["average_tokens"] == 0