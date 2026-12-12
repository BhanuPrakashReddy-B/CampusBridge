from functools import lru_cache

import numpy as np

from langchain_core.embeddings import Embeddings

from config.rag_config import RAG_EMBEDDING_DIMENSION

from src.embeddings.embedding import (
    embed_text,
    embed_texts
)


# ---------------- LANGCHAIN EMBEDDING ADAPTER ----------------

class CampusBridgeEmbeddings(Embeddings):

    def embed_documents(
        self,
        texts: list[str]
    ) -> list[list[float]]:

        if not texts:
            return []

        if any(
            not isinstance(text, str) or not text.strip()
            for text in texts
        ):
            raise ValueError(
                "Embedding documents must contain valid text"
            )

        vectors = np.asarray(
            embed_texts(texts, task_type="RETRIEVAL_DOCUMENT"),
            dtype=float
        )

        expected_shape = (
            len(texts),
            RAG_EMBEDDING_DIMENSION
        )

        if vectors.shape != expected_shape:
            raise ValueError(
                "Unexpected document embedding dimensions"
            )

        if not np.isfinite(vectors).all():
            raise ValueError(
                "Document embeddings contain invalid values"
            )

        return vectors.tolist()


    def embed_query(
        self,
        text: str
    ) -> list[float]:

        if not isinstance(text, str) or not text.strip():
            raise ValueError(
                "Embedding query cannot be empty"
            )

        vector = np.asarray(
            embed_text(text, task_type="RETRIEVAL_QUERY"),
            dtype=float
        )

        if vector.shape != (RAG_EMBEDDING_DIMENSION,):
            raise ValueError(
                "Unexpected query embedding dimensions"
            )

        if not np.isfinite(vector).all():
            raise ValueError(
                "Query embedding contains invalid values"
            )

        return vector.tolist()


# ---------------- GET EMBEDDING ADAPTER ----------------

@lru_cache(maxsize=1)
def get_rag_embeddings() -> CampusBridgeEmbeddings:

    return CampusBridgeEmbeddings()