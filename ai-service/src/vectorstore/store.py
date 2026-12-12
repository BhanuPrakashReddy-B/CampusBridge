import re
from pathlib import Path
from threading import RLock
from dataclasses import dataclass
from functools import lru_cache
from collections import Counter

import chromadb

from langchain_core.documents import Document

from config.config import (
    EMBEDDING_MODEL
)

from config.rag_config import (
    RAG_VECTORSTORE_DIR as VECTORSTORE_DIR,
    RAG_COLLECTION_NAME as COLLECTION_NAME,
    RAG_EMBEDDING_DIMENSION,
    SUPPORTED_SOURCE_TYPES
)

from src.embeddings.rag_embeddings import get_rag_embeddings

from src.ingestion.preprocessing import validate_metadata

from src.ingestion.community_loader import validate_source_id

from src.chunking.text_splitter import (
    split_documents,
    generate_chunk_id
)


INDEX_BATCH_SIZE = 32
READ_BATCH_SIZE = 500

STORE_LOCK = RLock()

CHUNK_ID_PATTERN = re.compile(r"^[a-f0-9]{64}$")


@dataclass
class IndexResult:

    total_chunks: int = 0
    added: int = 0
    skipped: int = 0


# ---------------- COLLECTION METADATA ----------------

def get_collection_metadata() -> dict:

    return {
        "hnsw:space": "cosine",
        "embedding_model": EMBEDDING_MODEL,
        "embedding_dimension": RAG_EMBEDDING_DIMENSION,
        "schema_version": 1
    }


# ---------------- VALIDATE COLLECTION ----------------

def validate_collection(collection) -> None:

    metadata = collection.metadata or {}

    expected = get_collection_metadata()

    for key, value in expected.items():

        if metadata.get(key) != value:

            raise ValueError(
                f"Incompatible vector collection: {key}. "
                f"Expected {value}, "
                f"found {metadata.get(key)}"
            )


# ---------------- INITIALIZE VECTOR STORE ----------------

class VectorStore:

    def __init__(
        self,
        persist_directory: str | Path = VECTORSTORE_DIR,
        collection_name: str = COLLECTION_NAME,
        embeddings=None
    ):

        self.persist_directory = Path(persist_directory)

        self.persist_directory.mkdir(
            parents=True,
            exist_ok=True
        )

        self.collection_name = collection_name

        self.embeddings = (
            embeddings
            if embeddings is not None
            else get_rag_embeddings()
        )

        self.client = chromadb.PersistentClient(
            path=str(self.persist_directory)
        )

        with STORE_LOCK:

            collections = self.client.list_collections()

            existing_names = {
                collection
                if isinstance(collection, str)
                else collection.name
                for collection in collections
            }

            if collection_name in existing_names:

                self.collection = self.client.get_collection(
                    name=collection_name,
                    embedding_function=None
                )

            else:

                self.collection = self.client.create_collection(
                    name=collection_name,
                    metadata=get_collection_metadata(),
                    embedding_function=None
                )

            validate_collection(self.collection)


    # ---------------- VALIDATE CHUNK ----------------

    def validate_chunk(self, chunk: Document) -> None:

        if not isinstance(chunk, Document):
            raise ValueError("Expected a LangChain Document")

        if not chunk.page_content.strip():
            raise ValueError("Chunk content cannot be empty")

        validate_metadata(chunk.metadata)

        chunk_id = chunk.id

        if (
            not isinstance(chunk_id, str)
            or not CHUNK_ID_PATTERN.fullmatch(chunk_id)
        ):
            raise ValueError("Invalid chunk ID")

        if chunk.metadata.get("chunk_id") != chunk_id:
            raise ValueError("Chunk metadata ID does not match")

        chunk_index = chunk.metadata.get("chunk_index")

        if type(chunk_index) is not int or chunk_index < 0:
            raise ValueError("Invalid chunk index")

        if generate_chunk_id(chunk) != chunk_id:
            raise ValueError("Chunk ID does not match its content")


    # ---------------- GET EXISTING CHUNK IDS ----------------

    def get_existing_ids(
        self,
        chunk_ids: list[str]
    ) -> set[str]:

        if not chunk_ids:
            return set()

        existing_ids = set()

        for start in range(
            0,
            len(chunk_ids),
            READ_BATCH_SIZE
        ):

            batch = chunk_ids[
                start:start + READ_BATCH_SIZE
            ]

            result = self.collection.get(
                ids=batch,
                include=[]
            )

            existing_ids.update(result["ids"])

        return existing_ids


    # ---------------- ADD DOCUMENT CHUNKS ----------------

    def add_chunks(
        self,
        chunks: list[Document]
    ) -> IndexResult:

        if not isinstance(chunks, list):
            raise ValueError("Chunks must be a list")

        result = IndexResult(
            total_chunks=len(chunks)
        )

        if not chunks:
            return result

        unique_chunks = {}

        for chunk in chunks:

            self.validate_chunk(chunk)

            unique_chunks.setdefault(
                chunk.id,
                chunk
            )

        with STORE_LOCK:

            existing_ids = self.get_existing_ids(
                list(unique_chunks.keys())
            )

            new_chunks = [
                chunk
                for chunk_id, chunk in unique_chunks.items()
                if chunk_id not in existing_ids
            ]

            result.skipped = (
                len(chunks) - len(new_chunks)
            )

            for start in range(
                0,
                len(new_chunks),
                INDEX_BATCH_SIZE
            ):

                batch = new_chunks[
                    start:start + INDEX_BATCH_SIZE
                ]

                texts = [
                    chunk.page_content
                    for chunk in batch
                ]

                vectors = self.embeddings.embed_documents(
                    texts
                )

                self.collection.add(
                    ids=[
                        chunk.id
                        for chunk in batch
                    ],
                    documents=texts,
                    embeddings=vectors,
                    metadatas=[
                        chunk.metadata
                        for chunk in batch
                    ]
                )

                result.added += len(batch)

        return result


    # ---------------- INDEX ORIGINAL DOCUMENTS ----------------

    def index_documents(
        self,
        documents: list[Document]
    ) -> IndexResult:

        chunks = split_documents(documents)

        return self.add_chunks(chunks)


    # ---------------- BUILD SOURCE FILTER ----------------

    def build_source_filter(
        self,
        source_type: str | None = None,
        source_id: str | None = None,
        source_group: str | None = None
    ) -> dict | None:

        conditions = []

        if source_type is not None:

            if source_type not in SUPPORTED_SOURCE_TYPES:
                raise ValueError("Unsupported source type")

            conditions.append({
                "source_type": {
                    "$eq": source_type
                }
            })

        if source_id is not None:

            source_id = validate_source_id(source_id)

            conditions.append({
                "source_id": {
                    "$eq": source_id
                }
            })

        if source_group is not None:

            if source_group not in ("campus", "community"):
                raise ValueError("Invalid source group")

            conditions.append({
                "source_group": {
                    "$eq": source_group
                }
            })

        if not conditions:
            return None

        if len(conditions) == 1:
            return conditions[0]

        return {
            "$and": conditions
        }


    # ---------------- GET STORED CHUNKS ----------------

    def get_chunks(
        self,
        source_type: str | None = None,
        source_id: str | None = None,
        source_group: str | None = None,
        limit: int = 100,
        offset: int = 0
    ) -> list[Document]:

        if type(limit) is not int or not 1 <= limit <= 500:
            raise ValueError("Limit must be between 1 and 500")

        if type(offset) is not int or offset < 0:
            raise ValueError("Offset cannot be negative")

        where = self.build_source_filter(
            source_type=source_type,
            source_id=source_id,
            source_group=source_group
        )

        options = {
            "limit": limit,
            "offset": offset,
            "include": [
                "documents",
                "metadatas"
            ]
        }

        if where is not None:
            options["where"] = where

        result = self.collection.get(**options)

        documents = []

        for chunk_id, text, metadata in zip(
            result["ids"],
            result["documents"],
            result["metadatas"]
        ):

            documents.append(
                Document(
                    id=chunk_id,
                    page_content=text,
                    metadata=metadata
                )
            )

        return documents


    # ---------------- GET SOURCE CHUNK IDS ----------------

    def get_source_chunk_ids(
        self,
        source_type: str,
        source_id: str
    ) -> list[str]:

        where = self.build_source_filter(
            source_type=source_type,
            source_id=source_id
        )

        chunk_ids = []

        offset = 0

        with STORE_LOCK:

            while True:

                result = self.collection.get(
                    where=where,
                    limit=READ_BATCH_SIZE,
                    offset=offset,
                    include=[]
                )

                ids = result["ids"]

                chunk_ids.extend(ids)

                if len(ids) < READ_BATCH_SIZE:
                    break

                offset += len(ids)

        return chunk_ids


    # ---------------- CHECK SOURCE EXISTS ----------------

    def source_exists(
        self,
        source_type: str,
        source_id: str
    ) -> bool:

        where = self.build_source_filter(
            source_type=source_type,
            source_id=source_id
        )

        result = self.collection.get(
            where=where,
            limit=1,
            include=[]
        )

        return bool(result["ids"])


    # ---------------- GET COLLECTION COUNT ----------------

    def count(self) -> int:

        return self.collection.count()


    # ---------------- GET KNOWLEDGE STATISTICS ----------------

    def get_statistics(self) -> dict:

        source_types = Counter()

        source_groups = Counter()

        source_chunk_counts = Counter()

        offset = 0

        with STORE_LOCK:

            total_chunks = self.collection.count()

            while offset < total_chunks:

                result = self.collection.get(
                    limit=READ_BATCH_SIZE,
                    offset=offset,
                    include=["metadatas"]
                )

                metadatas = result["metadatas"]

                if not metadatas:
                    break

                for metadata in metadatas:

                    source_type = metadata["source_type"]

                    source_group = metadata["source_group"]

                    source_id = metadata["source_id"]

                    source_types[source_type] += 1

                    source_groups[source_group] += 1

                    source_chunk_counts[
                        (source_type, source_id)
                    ] += 1

                offset += len(metadatas)

        unique_source_types = Counter(
            source_type
            for source_type, _ in source_chunk_counts
        )

        return {
            "collection_name": self.collection_name,
            "embedding_model": EMBEDDING_MODEL,
            "embedding_dimension": RAG_EMBEDDING_DIMENSION,
            "distance_metric": "cosine",
            "total_chunks": total_chunks,
            "total_sources": len(source_chunk_counts),
            "chunks_by_source_type": dict(source_types),
            "chunks_by_source_group": dict(source_groups),
            "sources_by_type": dict(unique_source_types)
        }


# ---------------- GET SHARED VECTOR STORE ----------------

@lru_cache(maxsize=1)
def get_vector_store() -> VectorStore:

    return VectorStore()