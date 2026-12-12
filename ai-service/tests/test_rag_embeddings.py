from unittest.mock import patch

import numpy as np
import pytest

from langchain_core.embeddings import Embeddings

from src.embeddings.rag_embeddings import (
    CampusBridgeEmbeddings,
    get_rag_embeddings
)


MODULE = "src.embeddings.rag_embeddings"

DIMENSION = 768


@pytest.fixture
def adapter():

    return CampusBridgeEmbeddings()


def test_langchain_interface(adapter):

    assert isinstance(adapter, Embeddings)


def test_cached_adapter():

    first = get_rag_embeddings()

    second = get_rag_embeddings()

    assert first is second


def test_embed_documents(adapter):

    vectors = np.ones((2, DIMENSION))

    with patch(
        f"{MODULE}.embed_texts",
        return_value=vectors
    ) as mocked:

        result = adapter.embed_documents([
            "Python programming",
            "Machine Learning"
        ])

    assert len(result) == 2

    assert len(result[0]) == DIMENSION

    assert isinstance(result, list)

    assert isinstance(result[0], list)

    mocked.assert_called_once()


def test_embed_query(adapter):

    vector = np.ones(DIMENSION)

    with patch(
        f"{MODULE}.embed_text",
        return_value=vector
    ):

        result = adapter.embed_query(
            "What is machine learning?"
        )

    assert isinstance(result, list)

    assert len(result) == DIMENSION


def test_empty_document_batch(adapter):

    assert adapter.embed_documents([]) == []


def test_invalid_document_text(adapter):

    with pytest.raises(ValueError):

        adapter.embed_documents([
            "Python",
            ""
        ])


def test_empty_query(adapter):

    with pytest.raises(ValueError):
        adapter.embed_query(" ")


def test_invalid_document_dimension(adapter):

    with patch(
        f"{MODULE}.embed_texts",
        return_value=np.ones((2, 100))
    ):

        with pytest.raises(ValueError):

            adapter.embed_documents([
                "Python",
                "SQL"
            ])


def test_invalid_query_dimension(adapter):

    with patch(
        f"{MODULE}.embed_text",
        return_value=np.ones(100)
    ):

        with pytest.raises(ValueError):
            adapter.embed_query("Python")


def test_invalid_embedding_values(adapter):

    vector = np.full(DIMENSION, np.nan)

    with patch(
        f"{MODULE}.embed_text",
        return_value=vector
    ):

        with pytest.raises(ValueError):
            adapter.embed_query("Python")


def test_real_document_embeddings(adapter):

    vectors = adapter.embed_documents([
        "Machine learning and artificial intelligence",
        "Deep learning and neural networks"
    ])

    assert len(vectors) == 2

    assert len(vectors[0]) == DIMENSION

    assert np.isclose(
        np.linalg.norm(vectors[0]),
        1.0,
        atol=1e-5
    )


def test_real_query_embedding(adapter):

    vector = adapter.embed_query(
        "University examination rules"
    )

    assert len(vector) == DIMENSION

    assert np.isclose(
        np.linalg.norm(vector),
        1.0,
        atol=1e-5
    )