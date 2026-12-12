import numpy as np
import pytest
from types import SimpleNamespace
from unittest.mock import patch

@pytest.fixture(autouse=True)
def mock_embedding_client():
    client = SimpleNamespace(models=SimpleNamespace(embed_content=lambda **kw: SimpleNamespace(embeddings=[SimpleNamespace(values=[1.0]*768) for _ in kw["contents"]])))
    with patch("src.embeddings.embedding.get_embedding_model", return_value=client):
        # Imported function is tested separately below.
        yield


from src.embeddings.embedding import (
    get_embedding_model,
    embed_text,
    embed_texts,
    get_embedding_info
)

from src.embeddings.text_chunker import (
    split_text_into_chunks,
    count_tokens
)


# ---------------- MODEL CACHING ----------------

def test_model_caching():

    from src.embeddings import embedding
    first = embedding.get_embedding_model()
    second = embedding.get_embedding_model()

    assert first is second


# ---------------- SINGLE EMBEDDING ----------------

def test_single_embedding():

    embedding = embed_text(
        "Machine Learning"
    )

    assert isinstance(
        embedding,
        np.ndarray
    )

    assert embedding.shape == (768,)


# ---------------- MULTIPLE EMBEDDINGS ----------------

def test_multiple_embeddings():

    embeddings = embed_texts([
        "Python",
        "Machine Learning",
        "Web Development"
    ])

    assert embeddings.shape == (3, 768)


# ---------------- NORMALIZED EMBEDDINGS ----------------

def test_normalized_embedding():

    embedding = embed_text(
        "Generative AI"
    )

    norm = np.linalg.norm(
        embedding
    )

    assert np.isclose(
        norm,
        1.0,
        atol=1e-5
    )


# ---------------- EMPTY TEXT ----------------

def test_empty_text():

    with pytest.raises(ValueError):

        embed_text("")


# ---------------- EMPTY TEXT LIST ----------------

def test_empty_text_list():

    with pytest.raises(ValueError):

        embed_texts([])


# ---------------- EMPTY TEXT IN BATCH ----------------

def test_empty_text_in_batch():

    with pytest.raises(ValueError):

        embed_texts([
            "Python",
            ""
        ])


# ---------------- MODEL INFORMATION ----------------

def test_model_information():

    info = get_embedding_info()

    assert info["embedding_dimension"] == 768

    assert info["device"] == "api"


# ---------------- SHORT TEXT CHUNKING ----------------

def test_short_text_chunking():

    text = "Python and Machine Learning"

    chunks = split_text_into_chunks(text)

    assert chunks == [text]


# ---------------- LONG TEXT CHUNKING ----------------

def test_long_text_chunking():

    text = "Python machine learning " * 200

    chunks = split_text_into_chunks(
        text,
        chunk_size=100,
        chunk_overlap=20
    )

    assert len(chunks) > 1

    for chunk in chunks:

        assert count_tokens(chunk) <= 100


# ---------------- EMPTY CHUNKING ----------------

def test_empty_chunking():

    assert split_text_into_chunks("") == []


# ---------------- INVALID CHUNK SIZE ----------------

def test_invalid_chunk_size():

    with pytest.raises(ValueError):

        split_text_into_chunks(
            "Python",
            chunk_size=0
        )


# ---------------- INVALID CHUNK OVERLAP ----------------

def test_invalid_chunk_overlap():

    with pytest.raises(ValueError):

        split_text_into_chunks(
            "Python",
            chunk_size=100,
            chunk_overlap=100
        )


# ---------------- TOKEN COUNT ----------------

def test_token_count():

    assert count_tokens(
        "Machine Learning"
    ) > 0

    assert count_tokens("") == 0