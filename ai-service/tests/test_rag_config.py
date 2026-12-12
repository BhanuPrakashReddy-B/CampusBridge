from unittest.mock import patch

import pytest

from config.rag_config import (
    validate_rag_config,
    initialize_rag_directories,
    get_rag_config,
    COMMUNITY_SOURCE_TYPES,
    CAMPUS_SOURCE_TYPES,
    SUPPORTED_SOURCE_TYPES
)


MODULE = "config.rag_config"


# ---------------- VALID CONFIGURATION ----------------

def test_valid_configuration():

    validate_rag_config()


# ---------------- INVALID COLLECTION ----------------

def test_invalid_collection_name():

    with patch(
        f"{MODULE}.RAG_COLLECTION_NAME",
        ""
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID CHUNK SIZE ----------------

def test_invalid_chunk_size():

    with patch(
        f"{MODULE}.RAG_CHUNK_SIZE",
        0
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- EXCESSIVE CHUNK SIZE ----------------

def test_excessive_chunk_size():

    with patch(
        f"{MODULE}.RAG_CHUNK_SIZE",
        500
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID CHUNK OVERLAP ----------------

def test_invalid_chunk_overlap():

    with patch(
        f"{MODULE}.RAG_CHUNK_OVERLAP",
        300
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID RETRIEVAL K ----------------

def test_invalid_retrieval_k():

    with patch(
        f"{MODULE}.RAG_RETRIEVAL_K",
        0
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID RETRIEVAL CANDIDATES ----------------

def test_invalid_retrieval_candidates():

    with patch(
        f"{MODULE}.RAG_RETRIEVAL_CANDIDATES",
        1
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID SIMILARITY THRESHOLD ----------------

def test_invalid_similarity_threshold():

    with patch(
        f"{MODULE}.RAG_SIMILARITY_THRESHOLD",
        1.5
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID HISTORY LIMIT ----------------

def test_invalid_history_limit():

    with patch(
        f"{MODULE}.RAG_MAX_HISTORY_MESSAGES",
        0
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID PDF LIMIT ----------------

def test_invalid_pdf_limit():

    with patch(
        f"{MODULE}.RAG_MAX_PDF_PAGES",
        0
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- INVALID WEBSITE TIMEOUT ----------------

def test_invalid_website_timeout():

    with patch(
        f"{MODULE}.RAG_WEB_TIMEOUT_SECONDS",
        -1
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- EMPTY ALLOWED DOMAINS ----------------

def test_empty_allowed_domains():

    with patch(
        f"{MODULE}.RAG_ALLOWED_DOMAINS",
        ()
    ):

        with pytest.raises(ValueError):

            validate_rag_config()


# ---------------- STORAGE INITIALIZATION ----------------

def test_initialize_directories(tmp_path):

    data_dir = tmp_path / "data"

    documents_dir = data_dir / "documents"

    processed_dir = data_dir / "processed"

    vectorstore_dir = tmp_path / "vectorstore"

    with (

        patch(
            f"{MODULE}.RAG_DATA_DIR",
            data_dir
        ),

        patch(
            f"{MODULE}.RAG_DOCUMENTS_DIR",
            documents_dir
        ),

        patch(
            f"{MODULE}.RAG_PROCESSED_DIR",
            processed_dir
        ),

        patch(
            f"{MODULE}.RAG_VECTORSTORE_DIR",
            vectorstore_dir
        )
    ):

        initialize_rag_directories()

        initialize_rag_directories()

    assert data_dir.is_dir()

    assert documents_dir.is_dir()

    assert processed_dir.is_dir()

    assert vectorstore_dir.is_dir()


# ---------------- SOURCE TYPE CONFIGURATION ----------------

def test_supported_source_types():

    assert len(COMMUNITY_SOURCE_TYPES) == 3

    assert len(CAMPUS_SOURCE_TYPES) == 2

    assert len(SUPPORTED_SOURCE_TYPES) == 5

    assert len(set(SUPPORTED_SOURCE_TYPES)) == 5

    assert "university_pdf" in SUPPORTED_SOURCE_TYPES

    assert "interview_experience" in SUPPORTED_SOURCE_TYPES


# ---------------- CONFIGURATION INFORMATION ----------------

def test_get_rag_config():

    config = get_rag_config()

    assert config["collection_name"]

    assert config["embedding_dimension"] == 768

    assert config["distance_metric"] == "cosine"

    assert config["chunking"]["unit"] == "estimated_tokens"

    assert "retrieval" in config

    assert "conversation" in config

    assert "pdf" in config

    assert "website" in config

    assert len(config["supported_source_types"]) == 5