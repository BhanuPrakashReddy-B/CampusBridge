import pytest

from unittest.mock import patch

from langchain_core.documents import Document

from src.vectorstore.synchronization import (
    synchronize_source,
    delete_source,
    delete_chunks,
    delete_question_knowledge,
    get_indexed_source_ids,
    reconcile_community_sources,
    metadata_changed
)

from test_vectorstore import (
    store,
    embeddings,
    create_chunk
)


MODULE = "src.vectorstore.synchronization"

SOURCE_ID = "507f1f77bcf86cd799439011"

QUESTION_ID = "507f1f77bcf86cd799439012"

ANSWER_ID = "507f1f77bcf86cd799439013"

OTHER_ID = "507f1f77bcf86cd799439014"


# ---------------- TEST DOCUMENT ----------------

@pytest.fixture
def document():

    return Document(
        page_content="University attendance regulations.",
        metadata={
            "source_type": "university_pdf",
            "source_id": SOURCE_ID,
            "source_group": "campus",
            "title": "Academic Regulations",
            "page": 1,
            "filename": "regulations.pdf"
        }
    )


# ---------------- SYNCHRONIZATION TESTS ----------------

def test_new_source(store, document):

    result = synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    assert result.previous_chunks == 0
    assert result.added > 0
    assert result.deleted == 0
    assert store.count() == result.total_chunks


def test_unchanged_source(store, document):

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    result = synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    assert result.added == 0
    assert result.deleted == 0
    assert result.updated == 0
    assert result.retained == result.total_chunks


def test_updated_source(store, document):

    first = synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    document.page_content = (
        "Updated examination regulations."
    )

    second = synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    assert second.added > 0
    assert second.deleted == first.total_chunks
    assert store.count() == second.total_chunks

    chunks = store.get_chunks(source_id=SOURCE_ID)

    assert all(
        "Updated" in chunk.page_content
        for chunk in chunks
    )


def test_metadata_only_update(
    store,
    embeddings,
    document
):

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    previous_calls = embeddings.calls

    document.metadata["title"] = "Updated Title"

    result = synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    assert result.added == 0
    assert result.deleted == 0
    assert result.updated > 0
    assert embeddings.calls == previous_calls

    chunks = store.get_chunks(source_id=SOURCE_ID)

    assert chunks[0].metadata["title"] == "Updated Title"


def test_timestamp_change_ignored():

    assert metadata_changed(
        {"title": "Rules", "indexed_at": "old"},
        {"title": "Rules", "indexed_at": "new"}
    ) is False


def test_metadata_change_detected():

    assert metadata_changed(
        {"vote_score": 5},
        {"vote_score": 10}
    ) is True


def test_removed_metadata_field(store, document):

    document.metadata["optional_field"] = "value"

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    document.metadata.pop("optional_field")

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    chunks = store.get_chunks(source_id=SOURCE_ID)

    assert "optional_field" not in chunks[0].metadata


def test_partial_chunk_changes(store, document):

    first = create_chunk(
        "Attendance regulations",
        source_id=SOURCE_ID,
        chunk_index=0
    )

    second = create_chunk(
        "Old examination regulations",
        source_id=SOURCE_ID,
        chunk_index=1
    )

    replacement = create_chunk(
        "New examination regulations",
        source_id=SOURCE_ID,
        chunk_index=1
    )

    store.add_chunks([first, second])

    with patch(
        f"{MODULE}.split_documents",
        return_value=[first, replacement]
    ):

        result = synchronize_source(
            "university_pdf",
            SOURCE_ID,
            [document],
            store
        )

    assert result.added == 1
    assert result.retained == 1
    assert result.deleted == 1
    assert store.count() == 2


def test_embedding_failure_preserves_old_chunks(
    store,
    embeddings,
    document
):

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    old_ids = store.get_source_chunk_ids(
        "university_pdf",
        SOURCE_ID
    )

    document.page_content = "New regulations."

    with patch.object(
        embeddings,
        "embed_documents",
        side_effect=RuntimeError("Embedding failed")
    ):

        with pytest.raises(RuntimeError):

            synchronize_source(
                "university_pdf",
                SOURCE_ID,
                [document],
                store
            )

    assert set(
        store.get_source_chunk_ids(
            "university_pdf",
            SOURCE_ID
        )
    ) == set(old_ids)


def test_empty_documents_rejected(store):

    with pytest.raises(ValueError):

        synchronize_source(
            "university_pdf",
            SOURCE_ID,
            [],
            store
        )


def test_empty_content_preserves_existing_source(
    store,
    document
):

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    previous_count = store.count()

    document.page_content = " "

    with pytest.raises(ValueError):

        synchronize_source(
            "university_pdf",
            SOURCE_ID,
            [document],
            store
        )

    assert store.count() == previous_count


def test_source_id_mismatch(store, document):

    with pytest.raises(ValueError):

        synchronize_source(
            "university_pdf",
            OTHER_ID,
            [document],
            store
        )


def test_source_type_mismatch(store, document):

    with pytest.raises(ValueError):

        synchronize_source(
            "university_website",
            SOURCE_ID,
            [document],
            store
        )


# ---------------- DELETION TESTS ----------------

def test_delete_source(store, document):

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    result = delete_source(
        "university_pdf",
        SOURCE_ID,
        store
    )

    assert result["deleted_chunks"] > 0
    assert result["existed"] is True
    assert store.count() == 0


def test_delete_missing_source(store):

    result = delete_source(
        "university_pdf",
        SOURCE_ID,
        store
    )

    assert result["deleted_chunks"] == 0
    assert result["existed"] is False


def test_delete_source_is_idempotent(store, document):

    synchronize_source(
        "university_pdf",
        SOURCE_ID,
        [document],
        store
    )

    delete_source(
        "university_pdf",
        SOURCE_ID,
        store
    )

    result = delete_source(
        "university_pdf",
        SOURCE_ID,
        store
    )

    assert result["deleted_chunks"] == 0


def test_delete_does_not_affect_other_sources(store):

    first = create_chunk(
        "First document",
        source_id=SOURCE_ID
    )

    second = create_chunk(
        "Second document",
        source_id=OTHER_ID
    )

    store.add_chunks([first, second])

    delete_source(
        "university_pdf",
        SOURCE_ID,
        store
    )

    assert store.count() == 1

    assert store.source_exists(
        "university_pdf",
        OTHER_ID
    )


def test_delete_empty_chunk_list(store):

    assert delete_chunks(store, []) == 0


def test_delete_duplicate_chunk_ids(store):

    chunk = create_chunk("University rules")

    store.add_chunks([chunk])

    result = delete_chunks(
        store,
        [chunk.id, chunk.id]
    )

    assert result == 1
    assert store.count() == 0


def test_delete_question_and_answers(store):

    question = create_chunk(
        "How to prepare for interviews?",
        source_type="community_question",
        source_id=QUESTION_ID
    )

    answer = create_chunk(
        "Practice DSA and SQL",
        source_type="community_answer",
        source_id=ANSWER_ID
    )

    answer.metadata["question_id"] = QUESTION_ID

    unrelated = create_chunk(
        "University regulations",
        source_id=OTHER_ID
    )

    store.add_chunks([
        question,
        answer,
        unrelated
    ])

    result = delete_question_knowledge(
        QUESTION_ID,
        store
    )

    assert result["deleted_question_chunks"] == 1
    assert result["deleted_answer_chunks"] == 1
    assert result["total_deleted_chunks"] == 2
    assert store.count() == 1


# ---------------- RECONCILIATION TESTS ----------------

def test_get_indexed_source_ids(store):

    chunks = [
        create_chunk(
            "First experience",
            source_type="interview_experience",
            source_id=SOURCE_ID
        ),
        create_chunk(
            "Second experience",
            source_type="interview_experience",
            source_id=OTHER_ID
        )
    ]

    store.add_chunks(chunks)

    result = get_indexed_source_ids(
        "interview_experience",
        store
    )

    assert result == {SOURCE_ID, OTHER_ID}


def test_reconcile_stale_sources(store):

    chunks = [
        create_chunk(
            "Active experience",
            source_type="interview_experience",
            source_id=SOURCE_ID
        ),
        create_chunk(
            "Deleted experience",
            source_type="interview_experience",
            source_id=OTHER_ID
        )
    ]

    store.add_chunks(chunks)

    result = reconcile_community_sources(
        "interview_experience",
        [SOURCE_ID],
        snapshot_complete=True,
        store=store
    )

    assert result["deleted_sources"] == 1
    assert result["deleted_chunks"] == 1
    assert store.count() == 1


def test_incomplete_snapshot_rejected(store):

    with pytest.raises(ValueError):

        reconcile_community_sources(
            "interview_experience",
            [],
            snapshot_complete=False,
            store=store
        )


def test_missing_sources_detected(store):

    result = reconcile_community_sources(
        "interview_experience",
        [SOURCE_ID],
        snapshot_complete=True,
        store=store
    )

    assert result["missing_sources"] == [SOURCE_ID]


def test_campus_reconciliation_rejected(store):

    with pytest.raises(ValueError):

        reconcile_community_sources(
            "university_pdf",
            [],
            snapshot_complete=True,
            store=store
        )


def test_complete_empty_snapshot(store):

    chunk = create_chunk(
        "Deleted experience",
        source_type="interview_experience",
        source_id=SOURCE_ID
    )

    store.add_chunks([chunk])

    result = reconcile_community_sources(
        "interview_experience",
        [],
        snapshot_complete=True,
        store=store
    )

    assert result["deleted_sources"] == 1
    assert store.count() == 0