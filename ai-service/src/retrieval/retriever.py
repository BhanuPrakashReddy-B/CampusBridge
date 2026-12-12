import math
from dataclasses import dataclass, field
from collections import Counter

from langchain_core.documents import Document

from config.rag_config import (
    RAG_RETRIEVAL_K,
    RAG_RETRIEVAL_CANDIDATES,
    RAG_SIMILARITY_THRESHOLD,
    RAG_MAX_QUESTION_LENGTH,
    RAG_MAX_CONTEXT_LENGTH,
    SUPPORTED_SOURCE_TYPES
)

from src.vectorstore.store import (
    VectorStore,
    get_vector_store,
    STORE_LOCK
)


MAX_CHUNKS_PER_SOURCE = 3


@dataclass
class RetrievedDocument:
    document: Document
    similarity_score: float
    distance: float

    def to_dict(self) -> dict:
        return {
            "chunk_id": self.document.id,
            "content": self.document.page_content,
            "metadata": self.document.metadata,
            "similarity_score": round(
                self.similarity_score, 4
            ),
            "distance": round(self.distance, 4)
        }


@dataclass
class RetrievalResult:
    query: str
    documents: list[RetrievedDocument] = field(
        default_factory=list
    )
    candidates_found: int = 0
    filtered_count: int = 0
    selected_count: int = 0
    context_length: int = 0
    similarity_threshold: float = RAG_SIMILARITY_THRESHOLD

    @property
    def has_results(self) -> bool:
        return bool(self.documents)

    @property
    def best_score(self) -> float:
        return max(
            (
                item.similarity_score
                for item in self.documents
            ),
            default=0.0
        )

    def to_dict(self) -> dict:
        return {
            "query": self.query,
            "has_results": self.has_results,
            "best_score": round(self.best_score, 4),
            "candidates_found": self.candidates_found,
            "filtered_count": self.filtered_count,
            "selected_count": self.selected_count,
            "context_length": self.context_length,
            "similarity_threshold": self.similarity_threshold,
            "documents": [
                item.to_dict()
                for item in self.documents
            ]
        }


# ---------------- VALIDATE QUERY ----------------

def validate_query(query: str) -> str:

    if not isinstance(query, str):
        raise ValueError("Query must be a string")

    query = " ".join(query.split())

    if not query:
        raise ValueError("Query cannot be empty")

    if len(query) > RAG_MAX_QUESTION_LENGTH:
        raise ValueError("Query exceeds maximum length")

    return query


# ---------------- VALIDATE RETRIEVAL OPTIONS ----------------

def validate_retrieval_options(
    k: int,
    candidates: int,
    threshold: float,
    max_context_length: int,
    max_chunks_per_source: int
) -> None:

    if type(k) is not int or not 1 <= k <= 50:
        raise ValueError("Invalid retrieval K")

    if (
        type(candidates) is not int
        or not k <= candidates <= 100
    ):
        raise ValueError("Invalid candidate count")

    if (
        isinstance(threshold, bool)
        or not isinstance(threshold, (int, float))
        or not math.isfinite(threshold)
        or not 0 <= threshold <= 1
    ):
        raise ValueError("Invalid similarity threshold")

    if (
        type(max_context_length) is not int
        or max_context_length <= 0
    ):
        raise ValueError("Invalid maximum context length")

    if (
        type(max_chunks_per_source) is not int
        or max_chunks_per_source <= 0
    ):
        raise ValueError("Invalid source chunk limit")


# ---------------- COSINE DISTANCE TO SIMILARITY ----------------

def distance_to_similarity(distance: float) -> float:

    distance = float(distance)

    if not math.isfinite(distance):
        raise ValueError("Invalid cosine distance")

    similarity = 1.0 - distance

    return max(-1.0, min(1.0, similarity))


# ---------------- BUILD RETRIEVAL FILTER ----------------

def build_retrieval_filter(
    source_group: str | None = None,
    source_types: list[str] | None = None
) -> dict | None:

    conditions = []

    if source_group is not None:

        if source_group not in ("campus", "community"):
            raise ValueError("Invalid source group")

        conditions.append({
            "source_group": {
                "$eq": source_group
            }
        })

    if source_types is not None:

        if not isinstance(source_types, list) or not source_types:
            raise ValueError("Source types must be a non-empty list")

        for source_type in source_types:

            if source_type not in SUPPORTED_SOURCE_TYPES:
                raise ValueError("Unsupported source type")

        source_types = list(dict.fromkeys(source_types))

        conditions.append({
            "source_type": {
                "$in": source_types
            }
        })

    if not conditions:
        return None

    if len(conditions) == 1:
        return conditions[0]

    return {"$and": conditions}


# ---------------- NORMALIZE CONTENT ----------------

def normalize_content(text: str) -> str:

    return " ".join(text.lower().split())


# ---------------- REMOVE DUPLICATE RESULTS ----------------

def remove_duplicate_results(
    documents: list[RetrievedDocument]
) -> list[RetrievedDocument]:

    unique_documents = []
    seen_ids = set()
    seen_content = set()

    for item in documents:

        document = item.document

        content = normalize_content(
            document.page_content
        )

        if document.id and document.id in seen_ids:
            continue

        if content in seen_content:
            continue

        if document.id:
            seen_ids.add(document.id)

        seen_content.add(content)
        unique_documents.append(item)

    return unique_documents


# ---------------- FILTER BY SIMILARITY ----------------

def filter_relevant_documents(
    documents: list[RetrievedDocument],
    threshold: float
) -> list[RetrievedDocument]:

    relevant_documents = [
        item
        for item in documents
        if item.similarity_score >= threshold
    ]

    return sorted(
        relevant_documents,
        key=lambda item: item.similarity_score,
        reverse=True
    )


# ---------------- SELECT FINAL DOCUMENTS ----------------

def select_documents(
    documents: list[RetrievedDocument],
    k: int,
    max_context_length: int,
    max_chunks_per_source: int
) -> list[RetrievedDocument]:

    selected = []
    source_counts = Counter()
    context_length = 0

    for item in documents:

        if len(selected) >= k:
            break

        document = item.document
        metadata = document.metadata

        source_key = (
            metadata.get("source_type"),
            metadata.get("source_id")
        )

        if source_counts[source_key] >= max_chunks_per_source:
            continue

        document_length = len(document.page_content)

        if context_length + document_length > max_context_length:
            continue

        selected.append(item)

        source_counts[source_key] += 1
        context_length += document_length

    return selected


# ---------------- SEMANTIC RETRIEVER ----------------

class KnowledgeRetriever:

    def __init__(
        self,
        store: VectorStore | None = None
    ):

        self.store = (
            store
            if store is not None
            else get_vector_store()
        )


    # ---------------- SEARCH VECTOR DATABASE ----------------

    def search(
        self,
        query: str,
        candidates: int,
        where: dict | None = None
    ) -> list[RetrievedDocument]:

        with STORE_LOCK:

            total_chunks = self.store.count()

            if total_chunks == 0:
                return []

            query_embedding = (
                self.store.embeddings.embed_query(query)
            )

            options = {
                "query_embeddings": [query_embedding],
                "n_results": min(
                    candidates,
                    total_chunks
                ),
                "include": [
                    "documents",
                    "metadatas",
                    "distances"
                ]
            }

            if where is not None:
                options["where"] = where

            result = self.store.collection.query(
                **options
            )

        documents = []

        for chunk_id, content, metadata, distance in zip(
            result["ids"][0],
            result["documents"][0],
            result["metadatas"][0],
            result["distances"][0]
        ):

            if not content or not content.strip():
                continue

            document = Document(
                id=chunk_id,
                page_content=content,
                metadata=metadata or {}
            )

            documents.append(
                RetrievedDocument(
                    document=document,
                    similarity_score=distance_to_similarity(
                        distance
                    ),
                    distance=float(distance)
                )
            )

        return sorted(
            documents,
            key=lambda item: item.similarity_score,
            reverse=True
        )


    # ---------------- RETRIEVE RELEVANT KNOWLEDGE ----------------

    def retrieve(
        self,
        query: str,
        k: int = RAG_RETRIEVAL_K,
        candidates: int = RAG_RETRIEVAL_CANDIDATES,
        threshold: float = RAG_SIMILARITY_THRESHOLD,
        source_group: str | None = None,
        source_types: list[str] | None = None,
        max_context_length: int = RAG_MAX_CONTEXT_LENGTH,
        max_chunks_per_source: int = MAX_CHUNKS_PER_SOURCE
    ) -> RetrievalResult:

        query = validate_query(query)

        validate_retrieval_options(
            k,
            candidates,
            threshold,
            max_context_length,
            max_chunks_per_source
        )

        where = build_retrieval_filter(
            source_group=source_group,
            source_types=source_types
        )

        candidates_found = self.search(
            query=query,
            candidates=candidates,
            where=where
        )

        relevant_documents = filter_relevant_documents(
            candidates_found,
            threshold
        )

        unique_documents = remove_duplicate_results(
            relevant_documents
        )

        selected_documents = select_documents(
            documents=unique_documents,
            k=k,
            max_context_length=max_context_length,
            max_chunks_per_source=max_chunks_per_source
        )

        context_length = sum(
            len(item.document.page_content)
            for item in selected_documents
        )

        return RetrievalResult(
            query=query,
            documents=selected_documents,
            candidates_found=len(candidates_found),
            filtered_count=(
                len(candidates_found)
                - len(relevant_documents)
            ),
            selected_count=len(selected_documents),
            context_length=context_length,
            similarity_threshold=threshold
        )


    # ---------------- RETRIEVE CAMPUS KNOWLEDGE ----------------

    def retrieve_campus(
        self,
        query: str,
        **kwargs
    ) -> RetrievalResult:

        return self.retrieve(
            query=query,
            source_group="campus",
            **kwargs
        )


    # ---------------- RETRIEVE COMMUNITY KNOWLEDGE ----------------

    def retrieve_community(
        self,
        query: str,
        **kwargs
    ) -> RetrievalResult:

        return self.retrieve(
            query=query,
            source_group="community",
            **kwargs
        )


    # ---------------- RETRIEVE INTERVIEW EXPERIENCES ----------------

    def retrieve_interviews(
        self,
        query: str,
        **kwargs
    ) -> RetrievalResult:

        return self.retrieve(
            query=query,
            source_types=["interview_experience"],
            **kwargs
        )


    # ---------------- RETRIEVE COMMUNITY Q&A ----------------

    def retrieve_qa(
        self,
        query: str,
        **kwargs
    ) -> RetrievalResult:

        return self.retrieve(
            query=query,
            source_types=[
                "community_question",
                "community_answer"
            ],
            **kwargs
        )


# ---------------- GET KNOWLEDGE RETRIEVER ----------------

def get_knowledge_retriever() -> KnowledgeRetriever:

    return KnowledgeRetriever()