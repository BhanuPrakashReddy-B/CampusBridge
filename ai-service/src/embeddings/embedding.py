import os
from functools import lru_cache
from threading import Lock

import numpy as np
from google import genai
from google.genai import types
from config.config import EMBEDDING_MODEL, require_api_key

DIMENSION = 768
BATCH_SIZE = int(os.getenv("EMBEDDING_BATCH_SIZE", "16"))
ENCODE_LOCK = Lock()

if not 1 <= BATCH_SIZE <= 100:
    raise ValueError("EMBEDDING_BATCH_SIZE must be between 1 and 100")


@lru_cache(maxsize=1)
def get_embedding_model():
    return genai.Client(
        api_key=require_api_key(),
        http_options=types.HttpOptions(timeout=30000)
    )


def embed_text(text: str, task_type: str = "SEMANTIC_SIMILARITY") -> np.ndarray:
    return embed_texts([text], task_type=task_type)[0]


def embed_texts(texts: list[str], task_type: str = "SEMANTIC_SIMILARITY") -> np.ndarray:
    if not texts or any(not text.strip() for text in texts):
        raise ValueError("Embedding texts cannot be empty")

    vectors = []
    with ENCODE_LOCK:
        client = get_embedding_model()
        for start in range(0, len(texts), BATCH_SIZE):
            batch = texts[start:start + BATCH_SIZE]
            result = client.models.embed_content(
                model=EMBEDDING_MODEL,
                contents=batch,
                config=types.EmbedContentConfig(
                    task_type=task_type,
                    output_dimensionality=DIMENSION
                )
            )
            rows = np.asarray([item.values for item in result.embeddings], dtype=np.float32)
            if rows.shape != (len(batch), DIMENSION) or not np.isfinite(rows).all():
                raise ValueError("Invalid embedding response")
            norms = np.linalg.norm(rows, axis=1, keepdims=True)
            if np.any(norms == 0) or not np.isfinite(norms).all():
                raise ValueError("Invalid embedding norm")
            vectors.append(rows / norms)
    return np.concatenate(vectors, axis=0)


def get_embedding_info() -> dict:
    return {"model_name": EMBEDDING_MODEL, "embedding_dimension": DIMENSION,
            "max_sequence_length": 2048, "device": "api",
            "batch_size": BATCH_SIZE, "normalized_embeddings": True}
