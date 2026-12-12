import pytest

from unittest.mock import patch

from langchain_core.documents import Document

from config.rag_config import RAG_MAX_QUESTION_LENGTH

from src.vectorstore.store import VectorStore

from src.retrieval.retriever import (
    KnowledgeRetriever,
    RetrievedDocument,
    RetrievalResult,
    validate_query,
    validate_retrieval_options,
    distance_to_similarity,
    build_retrieval_filter,
    normalize_content,
    remove_duplicate_results,
    filter_relevant_documents,
    select_documents
)

from test_vectorstore import (
    store,
    embeddings,
    create_chunk,
    TestEmbeddings
)


PDF_ID = "507f1f77bcf86cd799439011"
EXPERIENCE_ID = "507f1f77bcf86cd799439012"
QUESTION_ID = "507f1f77bcf86cd799439013"
WEBSITE_ID = "507f1f77bcf86cd799439014"


# ---------------- TEST HELPERS ----------------

def create_result(
    text: str,
    score: float,
    source_id: str = PDF_ID,
    source_type: str = "university_pdf",
    chunk_id: str | None = None
) -> RetrievedDocument:

    document = Document(
        id=chunk_id,
        page_content=text,
        metadata={
            "source_id": source_id,
            "source_type": source_type
        }
    )

    return RetrievedDocument(
        document=document,
        similarity_score=score,
        distance=1 - score
    )


# ---------------- TEST FIXTURES ----------------

@pytest.fixture
def retriever(store):

    return KnowledgeRetriever(store)


@pytest.fixture
def indexed_store(store):

    chunks = [
        create_chunk(
            "University attendance regulations",
            source_type="university_pdf",
            source_id=PDF_ID
        ),
        create_chunk(
            "Fidelity interview focused on DSA",
            source_type="interview_experience",
            source_id=EXPERIENCE_ID
        ),
        create_chunk(
            "How to prepare for interviews?",
            source_type="community_question",
            source_id=QUESTION_ID
        ),
        create_chunk(
            "University admission information",
            source_type="university_website",
            source_id=WEBSITE_ID
        )
    ]

    store.add_chunks(chunks)

    return store


# ---------------- QUERY VALIDATION ----------------

def test_valid_query():

    assert validate_query(
        "University attendance rules"
    ) == "University attendance rules"


def test_query_whitespace_normalization():

    assert validate_query(
        "  University   attendance\n rules  "
    ) == "University attendance rules"


def test_empty_query():

    with pytest.raises(ValueError):
        validate_query(" ")


def test_invalid_query_type():

    with pytest.raises(ValueError):
        validate_query(None)


def test_excessive_query_length():

    with pytest.raises(ValueError):

        validate_query(
            "a" * (RAG_MAX_QUESTION_LENGTH + 1)
        )


# ---------------- RETRIEVAL OPTIONS ----------------

@pytest.mark.parametrize(
    "options",
    [
        (0, 15, 0.35, 12000, 3),
        (5, 3, 0.35, 12000, 3),
        (5, 15, -0.1, 12000, 3),
        (5, 15, 1.1, 12000, 3),
        (5, 15, float("nan"), 12000, 3),
        (5, 15, 0.35, 0, 3),
        (5, 15, 0.35, 12000, 0)
    ]
)
def test_invalid_retrieval_options(options):

    with pytest.raises(ValueError):
        validate_retrieval_options(*options)


# ---------------- COSINE SIMILARITY ----------------

@pytest.mark.parametrize(
    "distance, expected",
    [
        (0.0, 1.0),
        (0.2, 0.8),
        (0.5, 0.5),
        (1.0, 0.0),
        (1.5, -0.5),
        (2.0, -1.0)
    ]
)
def test_distance_to_similarity(distance, expected):

    assert distance_to_similarity(
        distance
    ) == pytest.approx(expected)


def test_invalid_distance():

    with pytest.raises(ValueError):
        distance_to_similarity(float("nan"))


def test_similarity_rounding_boundary():

    assert distance_to_similarity(-0.000001) == 1.0


# ---------------- METADATA FILTERS ----------------

def test_no_metadata_filter():

    assert build_retrieval_filter() is None


def test_campus_filter():

    assert build_retrieval_filter(
        source_group="campus"
    ) == {
        "source_group": {
            "$eq": "campus"
        }
    }


def test_source_type_filter():

    assert build_retrieval_filter(
        source_types=["interview_experience"]
    ) == {
        "source_type": {
            "$in": ["interview_experience"]
        }
    }


def test_combined_filter():

    result = build_retrieval_filter(
        source_group="community",
        source_types=["community_question"]
    )

    assert "$and" in result
    assert len(result["$and"]) == 2


def test_invalid_source_group():

    with pytest.raises(ValueError):

        build_retrieval_filter(
            source_group="private"
        )


def test_invalid_source_type():

    with pytest.raises(ValueError):

        build_retrieval_filter(
            source_types=["private_message"]
        )


def test_empty_source_types():

    with pytest.raises(ValueError):

        build_retrieval_filter(
            source_types=[]
        )


# ---------------- RELEVANCE FILTERING ----------------

def test_filter_relevant_documents():

    documents = [
        create_result("First", 0.9),
        create_result("Second", 0.5),
        create_result("Third", 0.2)
    ]

    result = filter_relevant_documents(
        documents,
        threshold=0.35
    )

    assert len(result) == 2


def test_threshold_boundary():

    documents = [
        create_result("First", 0.35)
    ]

    result = filter_relevant_documents(
        documents,
        threshold=0.35
    )

    assert len(result) == 1


def test_relevance_sorting():

    documents = [
        create_result("First", 0.5),
        create_result("Second", 0.9),
        create_result("Third", 0.7)
    ]

    result = filter_relevant_documents(
        documents,
        threshold=0.35
    )

    scores = [
        item.similarity_score
        for item in result
    ]

    assert scores == [0.9, 0.7, 0.5]


def test_all_documents_irrelevant():

    documents = [
        create_result("First", 0.1),
        create_result("Second", 0.2)
    ]

    assert filter_relevant_documents(
        documents,
        threshold=0.35
    ) == []


# ---------------- DUPLICATE REDUCTION ----------------

def test_normalize_content():

    assert normalize_content(
        " University  RULES "
    ) == "university rules"


def test_remove_duplicate_content():

    documents = [
        create_result("University rules", 0.9),
        create_result("University rules", 0.8),
        create_result("Hostel rules", 0.7)
    ]

    result = remove_duplicate_results(documents)

    assert len(result) == 2
    assert result[0].similarity_score == 0.9


def test_remove_normalized_duplicates():

    documents = [
        create_result("University Rules", 0.9),
        create_result(" university  rules ", 0.8)
    ]

    assert len(
        remove_duplicate_results(documents)
    ) == 1


def test_remove_duplicate_ids():

    documents = [
        create_result(
            "First content",
            0.9,
            chunk_id="same-id"
        ),
        create_result(
            "Second content",
            0.8,
            chunk_id="same-id"
        )
    ]

    assert len(
        remove_duplicate_results(documents)
    ) == 1


# ---------------- FINAL DOCUMENT SELECTION ----------------

def test_top_k_selection():

    documents = [
        create_result(f"Document {i}", 0.9 - i * 0.1)
        for i in range(5)
    ]

    result = select_documents(
        documents,
        k=2,
        max_context_length=12000,
        max_chunks_per_source=5
    )

    assert len(result) == 2


def test_context_length_limit():

    documents = [
        create_result("a" * 100, 0.9),
        create_result("b" * 100, 0.8),
        create_result("c" * 100, 0.7)
    ]

    result = select_documents(
        documents,
        k=5,
        max_context_length=200,
        max_chunks_per_source=5
    )

    assert len(result) == 2


def test_oversized_document_skipped():

    documents = [
        create_result("a" * 500, 0.9),
        create_result("b" * 50, 0.8)
    ]

    result = select_documents(
        documents,
        k=5,
        max_context_length=100,
        max_chunks_per_source=5
    )

    assert len(result) == 1
    assert result[0].document.page_content == "b" * 50


def test_source_diversity():

    documents = [
        create_result("First", 0.9, PDF_ID),
        create_result("Second", 0.8, PDF_ID),
        create_result("Third", 0.7, PDF_ID),
        create_result("Fourth", 0.6, WEBSITE_ID)
    ]

    result = select_documents(
        documents,
        k=5,
        max_context_length=12000,
        max_chunks_per_source=2
    )

    assert len(result) == 3

    assert any(
        item.document.metadata["source_id"] == WEBSITE_ID
        for item in result
    )


# ---------------- VECTOR DATABASE RETRIEVAL ----------------

def test_empty_vector_store(retriever):

    result = retriever.retrieve(
        "University rules"
    )

    assert result.has_results is False
    assert result.selected_count == 0
    assert result.best_score == 0.0


def test_retrieve_documents(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "University attendance regulations",
        threshold=0.0
    )

    assert result.has_results is True
    assert result.selected_count > 0


def test_exact_match_retrieval(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "University attendance regulations",
        threshold=0.0
    )

    assert result.best_score == pytest.approx(
        1.0,
        abs=0.0001
    )

    assert result.documents[0].document.page_content == (
        "University attendance regulations"
    )


def test_campus_retrieval(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve_campus(
        "University rules",
        threshold=0.0
    )

    assert result.selected_count == 2

    assert all(
        item.document.metadata["source_group"] == "campus"
        for item in result.documents
    )


def test_community_retrieval(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve_community(
        "Interview preparation",
        threshold=0.0
    )

    assert result.selected_count == 2

    assert all(
        item.document.metadata["source_group"] == "community"
        for item in result.documents
    )


def test_interview_retrieval(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve_interviews(
        "Fidelity interview",
        threshold=0.0
    )

    assert result.selected_count == 1

    assert result.documents[0].document.metadata[
        "source_type"
    ] == "interview_experience"


def test_qa_retrieval(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve_qa(
        "Interview preparation",
        threshold=0.0
    )

    assert result.selected_count == 1

    assert result.documents[0].document.metadata[
        "source_type"
    ] == "community_question"


def test_filter_without_matching_sources(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "Interview answers",
        source_types=["community_answer"],
        threshold=0.0
    )

    assert result.has_results is False


def test_retrieval_threshold_filtering(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "University attendance regulations",
        threshold=0.99
    )

    assert result.selected_count == 1
    assert result.filtered_count == 3


def test_retrieval_top_k(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "University rules",
        k=2,
        threshold=0.0
    )

    assert result.selected_count == 2


def test_retrieval_result_serialization(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "University rules",
        threshold=0.0
    ).to_dict()

    assert result["has_results"] is True
    assert isinstance(result["documents"], list)

    assert "similarity_score" in result["documents"][0]
    assert "metadata" in result["documents"][0]


def test_retrieval_context_length(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    result = retriever.retrieve(
        "University rules",
        threshold=0.0,
        max_context_length=50
    )

    assert result.context_length <= 50


def test_retrieval_embedding_failure(indexed_store):

    retriever = KnowledgeRetriever(indexed_store)

    with patch.object(
        indexed_store.embeddings,
        "embed_query",
        side_effect=RuntimeError("Embedding failed")
    ):

        with pytest.raises(RuntimeError):

            retriever.retrieve(
                "University rules"
            )


def test_retrieval_result_statistics(retriever):

    documents = [
        create_result("Relevant document", 0.9),
        create_result("Irrelevant document", 0.1)
    ]

    with patch.object(
        retriever,
        "search",
        return_value=documents
    ):

        result = retriever.retrieve(
            "University rules"
        )

    assert result.candidates_found == 2
    assert result.filtered_count == 1
    assert result.selected_count == 1
    assert result.best_score == 0.9