from dataclasses import dataclass, asdict

from langchain_core.documents import Document

from config.rag_config import (
    SUPPORTED_SOURCE_TYPES,
    COMMUNITY_SOURCE_TYPES
)

from src.ingestion.community_loader import validate_source_id

from src.chunking.text_splitter import split_documents

from src.vectorstore.store import (
    VectorStore,
    get_vector_store,
    STORE_LOCK,
    INDEX_BATCH_SIZE,
    READ_BATCH_SIZE
)


@dataclass
class SyncResult:
    source_type: str
    source_id: str
    previous_chunks: int = 0
    total_chunks: int = 0
    added: int = 0
    retained: int = 0
    updated: int = 0
    deleted: int = 0

    def to_dict(self) -> dict:
        return asdict(self)


# ---------------- VALIDATE SOURCE ----------------

def validate_source(
    source_type: str,
    source_id: str
) -> str:

    if source_type not in SUPPORTED_SOURCE_TYPES:
        raise ValueError("Unsupported knowledge source type")

    return validate_source_id(source_id)


# ---------------- VALIDATE SOURCE DOCUMENTS ----------------

def validate_source_documents(
    documents: list[Document],
    source_type: str,
    source_id: str
) -> None:

    if not isinstance(documents, list) or not documents:
        raise ValueError("Source documents cannot be empty")

    for document in documents:

        if not isinstance(document, Document):
            raise ValueError("Expected a LangChain Document")

        metadata = document.metadata

        if metadata.get("source_type") != source_type:
            raise ValueError("Document source type mismatch")

        document_source_id = validate_source_id(
            metadata.get("source_id")
        )

        if document_source_id != source_id:
            raise ValueError("Document source ID mismatch")


# ---------------- DELETE CHUNKS ----------------

def delete_chunks(
    store: VectorStore,
    chunk_ids: list[str]
) -> int:

    if not chunk_ids:
        return 0

    deleted = 0

    with STORE_LOCK:

        existing_ids = store.get_existing_ids(
            list(set(chunk_ids))
        )

        ids = sorted(existing_ids)

        for start in range(0, len(ids), READ_BATCH_SIZE):

            batch = ids[start:start + READ_BATCH_SIZE]

            store.collection.delete(ids=batch)

            deleted += len(batch)

    return deleted


# ---------------- GET EXISTING METADATA ----------------

def get_existing_metadata(
    store: VectorStore,
    chunk_ids: list[str]
) -> dict:

    metadata_map = {}

    for start in range(
        0,
        len(chunk_ids),
        READ_BATCH_SIZE
    ):

        batch = chunk_ids[
            start:start + READ_BATCH_SIZE
        ]

        result = store.collection.get(
            ids=batch,
            include=["metadatas"]
        )

        for chunk_id, metadata in zip(
            result["ids"],
            result["metadatas"]
        ):
            metadata_map[chunk_id] = metadata

    return metadata_map


# ---------------- COMPARE METADATA ----------------

def metadata_changed(
    old_metadata: dict,
    new_metadata: dict
) -> bool:

    ignored_fields = {"indexed_at"}

    old_values = {
        key: value
        for key, value in old_metadata.items()
        if key not in ignored_fields
    }

    new_values = {
        key: value
        for key, value in new_metadata.items()
        if key not in ignored_fields
    }

    return old_values != new_values


# ---------------- UPDATE EXISTING METADATA ----------------

def update_chunk_metadata(
    store: VectorStore,
    chunks: list[Document]
) -> int:

    if not chunks:
        return 0

    updated = 0

    existing_metadata = get_existing_metadata(
        store,
        [chunk.id for chunk in chunks]
    )

    changed_chunks = [
        chunk
        for chunk in chunks
        if metadata_changed(
            existing_metadata.get(chunk.id, {}),
            chunk.metadata
        )
    ]

    for start in range(
        0,
        len(changed_chunks),
        INDEX_BATCH_SIZE
    ):

        batch = changed_chunks[
            start:start + INDEX_BATCH_SIZE
        ]

        metadata_updates = []

        for chunk in batch:

            old_metadata = existing_metadata[chunk.id]

            metadata = chunk.metadata.copy()

            # Chroma merges metadata updates.
            # None removes obsolete metadata fields.
            for key in old_metadata:

                if key not in metadata:
                    metadata[key] = None

            metadata_updates.append(metadata)

        store.collection.update(
            ids=[chunk.id for chunk in batch],
            metadatas=metadata_updates
        )

        updated += len(batch)

    return updated


# ---------------- SYNCHRONIZE KNOWLEDGE SOURCE ----------------

def synchronize_source(
    source_type: str,
    source_id: str,
    documents: list[Document],
    store: VectorStore | None = None
) -> SyncResult:

    source_id = validate_source(
        source_type,
        source_id
    )

    validate_source_documents(
        documents,
        source_type,
        source_id
    )

    store = store if store is not None else get_vector_store()

    chunks = split_documents(documents)

    if not chunks:
        raise ValueError(
            "Source contains no indexable content"
        )

    for chunk in chunks:
        store.validate_chunk(chunk)

    incoming_ids = {
        chunk.id for chunk in chunks
    }

    with STORE_LOCK:

        existing_ids = set(
            store.get_source_chunk_ids(
                source_type,
                source_id
            )
        )

        new_ids = incoming_ids - existing_ids

        retained_ids = incoming_ids & existing_ids

        stale_ids = existing_ids - incoming_ids

        new_chunks = [
            chunk
            for chunk in chunks
            if chunk.id in new_ids
        ]

        retained_chunks = [
            chunk
            for chunk in chunks
            if chunk.id in retained_ids
        ]

        result = SyncResult(
            source_type=source_type,
            source_id=source_id,
            previous_chunks=len(existing_ids),
            total_chunks=len(incoming_ids),
            retained=len(retained_ids)
        )

        # Add new chunks before deleting existing ones.
        if new_chunks:

            index_result = store.add_chunks(new_chunks)

            result.added = index_result.added

        # Update metadata without regenerating embeddings.
        result.updated = update_chunk_metadata(
            store,
            retained_chunks
        )

        # Remove chunks no longer present in the source.
        result.deleted = delete_chunks(
            store,
            list(stale_ids)
        )

        return result


# ---------------- DELETE COMPLETE SOURCE ----------------

def delete_source(
    source_type: str,
    source_id: str,
    store: VectorStore | None = None
) -> dict:

    source_id = validate_source(
        source_type,
        source_id
    )

    store = store if store is not None else get_vector_store()

    with STORE_LOCK:

        chunk_ids = store.get_source_chunk_ids(
            source_type,
            source_id
        )

        deleted = delete_chunks(
            store,
            chunk_ids
        )

    return {
        "source_type": source_type,
        "source_id": source_id,
        "deleted_chunks": deleted,
        "existed": bool(chunk_ids)
    }


# ---------------- DELETE QUESTION AND ANSWERS ----------------

def delete_question_knowledge(
    question_id: str,
    store: VectorStore | None = None
) -> dict:

    question_id = validate_source_id(question_id)

    store = store if store is not None else get_vector_store()

    answer_filter = {
        "$and": [
            {
                "source_type": {
                    "$eq": "community_answer"
                }
            },
            {
                "question_id": {
                    "$eq": question_id
                }
            }
        ]
    }

    with STORE_LOCK:

        answer_ids = []
        offset = 0

        while True:

            result = store.collection.get(
                where=answer_filter,
                limit=READ_BATCH_SIZE,
                offset=offset,
                include=[]
            )

            ids = result["ids"]

            answer_ids.extend(ids)

            if len(ids) < READ_BATCH_SIZE:
                break

            offset += len(ids)

        deleted_answers = delete_chunks(
            store,
            answer_ids
        )

        question_result = delete_source(
            "community_question",
            question_id,
            store
        )

    return {
        "question_id": question_id,
        "deleted_question_chunks": (
            question_result["deleted_chunks"]
        ),
        "deleted_answer_chunks": deleted_answers,
        "total_deleted_chunks": (
            question_result["deleted_chunks"]
            + deleted_answers
        )
    }


# ---------------- GET INDEXED SOURCE IDS ----------------

def get_indexed_source_ids(
    source_type: str,
    store: VectorStore | None = None
) -> set[str]:

    if source_type not in SUPPORTED_SOURCE_TYPES:
        raise ValueError("Unsupported knowledge source type")

    store = store if store is not None else get_vector_store()

    where = store.build_source_filter(
        source_type=source_type
    )

    source_ids = set()
    offset = 0

    with STORE_LOCK:

        while True:

            result = store.collection.get(
                where=where,
                limit=READ_BATCH_SIZE,
                offset=offset,
                include=["metadatas"]
            )

            metadatas = result["metadatas"]

            if not metadatas:
                break

            for metadata in metadatas:
                source_ids.add(metadata["source_id"])

            if len(metadatas) < READ_BATCH_SIZE:
                break

            offset += len(metadatas)

    return source_ids


# ---------------- RECONCILE COMMUNITY SOURCES ----------------

def reconcile_community_sources(
    source_type: str,
    active_source_ids: list[str],
    snapshot_complete: bool = False,
    store: VectorStore | None = None
) -> dict:

    if source_type not in COMMUNITY_SOURCE_TYPES:
        raise ValueError(
            "Reconciliation supports community sources only"
        )

    if snapshot_complete is not True:
        raise ValueError(
            "A complete source snapshot is required"
        )

    if not isinstance(active_source_ids, list):
        raise ValueError("Source IDs must be a list")

    active_ids = {
        validate_source_id(source_id)
        for source_id in active_source_ids
    }

    store = store if store is not None else get_vector_store()

    with STORE_LOCK:

        indexed_ids = get_indexed_source_ids(
            source_type,
            store
        )

        stale_ids = indexed_ids - active_ids

        deleted_chunks = 0

        for source_id in sorted(stale_ids):

            if source_type == "community_question":

                result = delete_question_knowledge(
                    source_id,
                    store
                )

                deleted_chunks += result[
                    "total_deleted_chunks"
                ]

            else:

                result = delete_source(
                    source_type,
                    source_id,
                    store
                )

                deleted_chunks += result[
                    "deleted_chunks"
                ]

    return {
        "source_type": source_type,
        "active_sources": len(active_ids),
        "previously_indexed_sources": len(indexed_ids),
        "deleted_sources": len(stale_ids),
        "deleted_chunks": deleted_chunks,
        "missing_sources": sorted(
            active_ids - indexed_ids
        )
    }