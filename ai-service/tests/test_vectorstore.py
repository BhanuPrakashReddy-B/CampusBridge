import hashlib

import numpy as np
import pytest

from langchain_core.documents import Document

from langchain_core.embeddings import Embeddings

from config.config import EMBEDDING_MODEL

from src.chunking.text_splitter import generate_chunk_id

from src.vectorstore.store import (
    VectorStore,
    IndexResult,
    get_collection_metadata,
    validate_collection
)


PDF_ID = "507f1f77bcf86cd799439011"

WEBSITE_ID = "507f1f77bcf86cd799439012"

EXPERIENCE_ID = "507f1f77bcf86cd799439013"

QUESTION_ID = "507f1f77bcf86cd799439014"

DIMENSION = 768


# ---------------- TEST EMBEDDING MODEL ----------------

class TestEmbeddings(Embeddings):

    __test__ = False

    def __init__(self):

        self.calls = 0
        self.embedded_documents = 0

    def embed_query(self, text: str) -> list[float]:

        digest = hashlib.sha256(
            text.encode("utf-8")
        ).digest()

        vector = np.resize(
            np.frombuffer(
                digest,
                dtype=np.uint8
            ).astype(float),
            DIMENSION
        )

        vector = vector / np.linalg.norm(vector)

        return vector.tolist()

    def embed_documents(
        self,
        texts: list[str]
    ) -> list[list[float]]:

        self.calls += 1

        self.embedded_documents += len(texts)

        return [
            self.embed_query(text)
            for text in texts
        ]


# ---------------- CREATE TEST CHUNK ----------------

def create_chunk(
    text: str,
    source_type: str = "university_pdf",
    source_id: str = PDF_ID,
    chunk_index: int = 0,
    page: int = 1
) -> Document:

    source_group = (
        "campus"
        if source_type.startswith("university_")
        else "community"
    )

    metadata = {
        "source_id": source_id,
        "source_type": source_type,
        "source_group": source_group,
        "title": "Test Document",
        "chunk_index": chunk_index,
        "total_chunks": 1,
        "token_count": len(text.split())
    }

    if source_type == "university_pdf":

        metadata["page"] = page

        metadata["filename"] = "test.pdf"

    if source_type == "university_website":

        metadata["url"] = "https://www.sastra.edu/"

    document = Document(
        page_content=text,
        metadata=metadata
    )

    document.id = generate_chunk_id(document)

    document.metadata["chunk_id"] = document.id

    return document


# ---------------- TEST FIXTURES ----------------

@pytest.fixture
def embeddings():

    return TestEmbeddings()


@pytest.fixture
def store(tmp_path, embeddings):

    return VectorStore(
        persist_directory=tmp_path / "chroma",
        collection_name="test_knowledge",
        embeddings=embeddings
    )


@pytest.fixture
def sample_chunks():

    return [
        create_chunk(
            "University attendance regulations",
            chunk_index=0
        ),
        create_chunk(
            "University examination rules",
            chunk_index=1
        ),
        create_chunk(
            "University admission information",
            source_type="university_website",
            source_id=WEBSITE_ID
        ),
        create_chunk(
            "Fidelity interview focused on DSA",
            source_type="interview_experience",
            source_id=EXPERIENCE_ID
        ),
        create_chunk(
            "How to prepare for placement interviews?",
            source_type="community_question",
            source_id=QUESTION_ID
        )
    ]


# ---------------- COLLECTION INITIALIZATION ----------------

def test_create_collection(store):

    assert store.collection_name == "test_knowledge"

    assert store.count() == 0


def test_collection_metadata(store):

    metadata = store.collection.metadata

    assert metadata["embedding_model"] == EMBEDDING_MODEL

    assert metadata["embedding_dimension"] == DIMENSION

    assert metadata["hnsw:space"] == "cosine"


def test_validate_collection(store):

    validate_collection(store.collection)


def test_incompatible_collection(store):

    collection = store.client.create_collection(
        name="incompatible_knowledge",
        metadata={
            **get_collection_metadata(),
            "embedding_dimension": 100
        },
        embedding_function=None
    )

    with pytest.raises(
        ValueError,
        match="Incompatible vector collection"
    ):

        validate_collection(collection)


# ---------------- CHUNK INDEXING ----------------

def test_add_chunks(store, sample_chunks):

    result = store.add_chunks(sample_chunks)

    assert isinstance(result, IndexResult)

    assert result.total_chunks == 5

    assert result.added == 5

    assert result.skipped == 0

    assert store.count() == 5


def test_empty_chunk_batch(store):

    result = store.add_chunks([])

    assert result.total_chunks == 0

    assert result.added == 0

    assert result.skipped == 0


def test_duplicate_indexing(store, sample_chunks):

    store.add_chunks(sample_chunks)

    result = store.add_chunks(sample_chunks)

    assert result.added == 0

    assert result.skipped == 5

    assert store.count() == 5


def test_duplicates_in_same_batch(store, sample_chunks):

    chunk = sample_chunks[0]

    result = store.add_chunks([
        chunk,
        chunk,
        chunk
    ])

    assert result.total_chunks == 3

    assert result.added == 1

    assert result.skipped == 2

    assert store.count() == 1


def test_partial_duplicate_batch(store, sample_chunks):

    store.add_chunks(sample_chunks[:3])

    result = store.add_chunks(sample_chunks)

    assert result.added == 2

    assert result.skipped == 3

    assert store.count() == 5


def test_duplicate_embeddings_not_generated(
    store,
    embeddings,
    sample_chunks
):

    store.add_chunks(sample_chunks)

    assert embeddings.embedded_documents == 5

    store.add_chunks(sample_chunks)

    assert embeddings.embedded_documents == 5


def test_batch_embedding_calls(store, embeddings):

    chunks = [
        create_chunk(
            f"Document chunk number {index}",
            chunk_index=index
        )
        for index in range(70)
    ]

    result = store.add_chunks(chunks)

    assert result.added == 70

    assert embeddings.calls == 3

    assert embeddings.embedded_documents == 70


# ---------------- CHUNK VALIDATION ----------------

def test_invalid_chunk_id(store, sample_chunks):

    chunk = sample_chunks[0]

    chunk.id = "invalid-id"

    with pytest.raises(ValueError):
        store.add_chunks([chunk])


def test_mismatched_metadata_id(store, sample_chunks):

    chunk = sample_chunks[0]

    chunk.metadata["chunk_id"] = "different-id"

    with pytest.raises(ValueError):
        store.add_chunks([chunk])


def test_modified_chunk_content(store, sample_chunks):

    chunk = sample_chunks[0]

    chunk.page_content += " Modified content"

    with pytest.raises(ValueError):
        store.add_chunks([chunk])


def test_empty_chunk_content(store, sample_chunks):

    chunk = sample_chunks[0]

    chunk.page_content = ""

    with pytest.raises(ValueError):
        store.add_chunks([chunk])


def test_invalid_chunk_type(store):

    with pytest.raises(ValueError):
        store.add_chunks(["invalid"])


# ---------------- EXISTING CHUNK IDS ----------------

def test_get_existing_ids(store, sample_chunks):

    store.add_chunks(sample_chunks)

    ids = [
        chunk.id
        for chunk in sample_chunks
    ]

    result = store.get_existing_ids(ids)

    assert result == set(ids)


def test_missing_chunk_ids(store):

    assert store.get_existing_ids(
        ["a" * 64]
    ) == set()


def test_empty_existing_ids(store):

    assert store.get_existing_ids([]) == set()


# ---------------- METADATA FILTERING ----------------

def test_get_all_chunks(store, sample_chunks):

    store.add_chunks(sample_chunks)

    documents = store.get_chunks()

    assert len(documents) == 5

    assert all(
        isinstance(document, Document)
        for document in documents
    )


def test_filter_by_source_type(store, sample_chunks):

    store.add_chunks(sample_chunks)

    documents = store.get_chunks(
        source_type="university_pdf"
    )

    assert len(documents) == 2

    assert all(
        document.metadata["source_type"] == "university_pdf"
        for document in documents
    )


def test_filter_campus_group(store, sample_chunks):

    store.add_chunks(sample_chunks)

    documents = store.get_chunks(
        source_group="campus"
    )

    assert len(documents) == 3


def test_filter_community_group(store, sample_chunks):

    store.add_chunks(sample_chunks)

    documents = store.get_chunks(
        source_group="community"
    )

    assert len(documents) == 2


def test_filter_by_source_id(store, sample_chunks):

    store.add_chunks(sample_chunks)

    documents = store.get_chunks(
        source_id=PDF_ID
    )

    assert len(documents) == 2


def test_combined_filters(store, sample_chunks):

    store.add_chunks(sample_chunks)

    documents = store.get_chunks(
        source_type="university_pdf",
        source_id=PDF_ID,
        source_group="campus"
    )

    assert len(documents) == 2


def test_invalid_source_type(store):

    with pytest.raises(ValueError):

        store.get_chunks(
            source_type="private_message"
        )


def test_invalid_source_group(store):

    with pytest.raises(ValueError):

        store.get_chunks(
            source_group="invalid"
        )


def test_invalid_source_id(store):

    with pytest.raises(ValueError):

        store.get_chunks(
            source_id="invalid"
        )


def test_chunk_pagination(store, sample_chunks):

    store.add_chunks(sample_chunks)

    first = store.get_chunks(
        limit=2,
        offset=0
    )

    second = store.get_chunks(
        limit=2,
        offset=2
    )

    assert len(first) == 2

    assert len(second) == 2

    assert not (
        {chunk.id for chunk in first}
        & {chunk.id for chunk in second}
    )


def test_invalid_pagination(store):

    with pytest.raises(ValueError):
        store.get_chunks(limit=501)

    with pytest.raises(ValueError):
        store.get_chunks(offset=-1)


# ---------------- SOURCE MANAGEMENT ----------------

def test_source_exists(store, sample_chunks):

    store.add_chunks(sample_chunks)

    assert store.source_exists(
        "university_pdf",
        PDF_ID
    ) is True


def test_source_does_not_exist(store):

    assert store.source_exists(
        "university_pdf",
        PDF_ID
    ) is False


def test_get_source_chunk_ids(store, sample_chunks):

    store.add_chunks(sample_chunks)

    ids = store.get_source_chunk_ids(
        "university_pdf",
        PDF_ID
    )

    assert len(ids) == 2

    assert set(ids) == {
        sample_chunks[0].id,
        sample_chunks[1].id
    }


# ---------------- STATISTICS ----------------

def test_empty_statistics(store):

    result = store.get_statistics()

    assert result["total_chunks"] == 0

    assert result["total_sources"] == 0

    assert result["chunks_by_source_type"] == {}


def test_knowledge_statistics(store, sample_chunks):

    store.add_chunks(sample_chunks)

    result = store.get_statistics()

    assert result["total_chunks"] == 5

    assert result["total_sources"] == 4

    assert result["embedding_dimension"] == DIMENSION

    assert result["chunks_by_source_group"] == {
        "campus": 3,
        "community": 2
    }

    assert result["chunks_by_source_type"] == {
        "university_pdf": 2,
        "university_website": 1,
        "interview_experience": 1,
        "community_question": 1
    }

    assert result["sources_by_type"]["university_pdf"] == 1


# ---------------- PERSISTENCE ----------------

def test_persistent_storage(
    store,
    embeddings,
    sample_chunks
):

    store.add_chunks(sample_chunks)

    reopened_store = VectorStore(
        persist_directory=store.persist_directory,
        collection_name=store.collection_name,
        embeddings=embeddings
    )

    assert reopened_store.count() == 5

    documents = reopened_store.get_chunks()

    assert len(documents) == 5


# ---------------- COMPLETE INDEXING PIPELINE ----------------

def test_index_original_documents(store):

    document = Document(
        page_content=(
            "Students must follow university academic "
            "regulations and examination rules."
        ),
        metadata={
            "source_id": PDF_ID,
            "source_type": "university_pdf",
            "source_group": "campus",
            "title": "Academic Regulations",
            "page": 1
        }
    )

    result = store.index_documents([document])

    assert result.added > 0

    assert store.count() == result.added

    documents = store.get_chunks()

    assert documents[0].metadata["source_id"] == PDF_ID