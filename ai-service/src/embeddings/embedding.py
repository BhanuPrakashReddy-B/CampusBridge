import os

from functools import lru_cache
from threading import Lock

import numpy as np

from sentence_transformers import SentenceTransformer

from config.config import EMBEDDING_MODEL


MODEL_LOCK = Lock()

ENCODE_LOCK = Lock()

BATCH_SIZE = int(os.getenv("EMBEDDING_BATCH_SIZE", "16"))

if BATCH_SIZE <= 0:
    raise ValueError("EMBEDDING_BATCH_SIZE must be positive")


# ---------------- LOAD EMBEDDING MODEL ----------------

@lru_cache(maxsize=1)
def load_embedding_model() -> SentenceTransformer:

    model = SentenceTransformer(
        EMBEDDING_MODEL,
        device="cpu"
    )

    return model


# ---------------- GET EMBEDDING MODEL ----------------

def get_embedding_model() -> SentenceTransformer:

    with MODEL_LOCK:

        return load_embedding_model()


# ---------------- GENERATE SINGLE EMBEDDING ----------------

def embed_text(text: str) -> np.ndarray:

    if not text.strip():
        raise ValueError("Text cannot be empty")

    embeddings = embed_texts([text])

    return embeddings[0]


# ---------------- GENERATE MULTIPLE EMBEDDINGS ----------------

def embed_texts(texts: list[str]) -> np.ndarray:

    if not texts:
        raise ValueError("Text list cannot be empty")

    if any(not text.strip() for text in texts):
        raise ValueError("Texts cannot contain empty strings")

    model = get_embedding_model()

    with ENCODE_LOCK:

        embeddings = model.encode(
            texts,
            batch_size=BATCH_SIZE,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False
        )

    return embeddings


# ---------------- GET MODEL INFORMATION ----------------

def get_embedding_info() -> dict:

    model = get_embedding_model()

    return {
        "model_name": EMBEDDING_MODEL,

        "embedding_dimension":
            model.get_embedding_dimension(),

        "max_sequence_length":
            model.max_seq_length,

        "device": str(model.device),

        "batch_size": BATCH_SIZE,

        "normalized_embeddings": True
    }