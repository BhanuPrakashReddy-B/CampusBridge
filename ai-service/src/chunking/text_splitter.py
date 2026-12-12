import hashlib
import json

from langchain_core.documents import Document

from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)

from config.rag_config import (
    RAG_CHUNK_SIZE,
    RAG_CHUNK_OVERLAP
)

from src.embeddings.embedding import get_embedding_model

from src.ingestion.preprocessing import preprocess_documents


# ---------------- GET TOKENIZER ----------------

def get_tokenizer():

    model = get_embedding_model()

    return model.tokenizer


# ---------------- COUNT TOKENS ----------------

def count_tokens(text: str) -> int:

    tokenizer = get_tokenizer()

    tokens = tokenizer.encode(
        text,
        add_special_tokens=False,
        truncation=False,
        verbose=False
    )

    return len(tokens)


# ---------------- VALIDATE CHUNK CONFIGURATION ----------------

def validate_chunk_config(
    chunk_size: int,
    chunk_overlap: int
) -> None:

    if chunk_size <= 0:
        raise ValueError("Chunk size must be positive")

    if not 0 <= chunk_overlap < chunk_size:
        raise ValueError("Invalid chunk overlap")

    model = get_embedding_model()

    special_tokens = model.tokenizer.num_special_tokens_to_add(
        pair=False
    )

    max_tokens = model.max_seq_length - special_tokens

    if chunk_size > max_tokens:
        raise ValueError(
            f"Chunk size cannot exceed {max_tokens} tokens"
        )


# ---------------- CREATE TEXT SPLITTER ----------------

def create_text_splitter(
    chunk_size: int = RAG_CHUNK_SIZE,
    chunk_overlap: int = RAG_CHUNK_OVERLAP
) -> RecursiveCharacterTextSplitter:

    validate_chunk_config(
        chunk_size,
        chunk_overlap
    )

    return RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        length_function=count_tokens,
        separators=[
            "\n\n",
            "\n",
            ". ",
            "; ",
            ", ",
            " ",
            ""
        ],
        keep_separator=True,
        strip_whitespace=True
    )


# ---------------- GENERATE STABLE CHUNK ID ----------------

def generate_chunk_id(document: Document) -> str:

    metadata = document.metadata

    identity = {
        "source_type": metadata["source_type"],
        "source_id": metadata["source_id"],
        "page": metadata.get("page", 0),
        "chunk_index": metadata["chunk_index"],
        "content": document.page_content
    }

    serialized = json.dumps(
        identity,
        ensure_ascii=False,
        sort_keys=True
    )

    return hashlib.sha256(
        serialized.encode("utf-8")
    ).hexdigest()


# ---------------- ENFORCE TOKEN LIMIT ----------------

def enforce_token_limit(
    text: str,
    chunk_size: int
) -> list[str]:

    if count_tokens(text) <= chunk_size:
        return [text]

    # Fallback when recursive splitting produces
    # a chunk exceeding the token limit.
    if len(text) <= 1:
        raise ValueError(
            "Unable to split text within token limit"
        )

    middle = len(text) // 2

    left = text[:middle].strip()
    right = text[middle:].strip()

    chunks = []

    if left:
        chunks.extend(
            enforce_token_limit(left, chunk_size)
        )

    if right:
        chunks.extend(
            enforce_token_limit(right, chunk_size)
        )

    return chunks


# ---------------- SPLIT SINGLE DOCUMENT ----------------

def split_document(
    document: Document,
    splitter: RecursiveCharacterTextSplitter,
    chunk_size: int
) -> list[Document]:

    raw_chunks = splitter.split_text(
        document.page_content
    )

    texts = []

    for text in raw_chunks:

        text = text.strip()

        if not text:
            continue

        texts.extend(
            enforce_token_limit(text, chunk_size)
        )

    chunks = []

    total_chunks = len(texts)

    for index, text in enumerate(texts):

        metadata = {
            **document.metadata,
            "chunk_index": index,
            "total_chunks": total_chunks,
            "token_count": count_tokens(text),
            "character_count": len(text),
            "word_count": len(text.split()),
            "line_count": len(text.splitlines())
        }

        chunk = Document(
            page_content=text,
            metadata=metadata
        )

        chunk_id = generate_chunk_id(chunk)

        chunk.id = chunk_id

        chunk.metadata["chunk_id"] = chunk_id

        chunks.append(chunk)

    return chunks


# ---------------- SPLIT DOCUMENT BATCH ----------------

def split_documents(
    documents: list[Document],
    chunk_size: int = RAG_CHUNK_SIZE,
    chunk_overlap: int = RAG_CHUNK_OVERLAP
) -> list[Document]:

    processed_documents = preprocess_documents(
        documents
    )

    if not processed_documents:
        return []

    splitter = create_text_splitter(
        chunk_size,
        chunk_overlap
    )

    chunks = []

    seen_chunk_ids = set()

    for document in processed_documents:

        document_chunks = split_document(
            document,
            splitter,
            chunk_size
        )

        for chunk in document_chunks:

            if chunk.id in seen_chunk_ids:
                continue

            seen_chunk_ids.add(chunk.id)

            chunks.append(chunk)

    return chunks


# ---------------- GET CHUNK STATISTICS ----------------

def get_chunk_statistics(
    chunks: list[Document]
) -> dict:

    if not chunks:

        return {
            "total_chunks": 0,
            "total_sources": 0,
            "total_tokens": 0,
            "average_tokens": 0,
            "min_tokens": 0,
            "max_tokens": 0,
            "source_distribution": {}
        }

    token_counts = [
        chunk.metadata["token_count"]
        for chunk in chunks
    ]

    sources = set()

    source_distribution = {}

    for chunk in chunks:

        source_type = chunk.metadata["source_type"]

        source_id = chunk.metadata["source_id"]

        sources.add((source_type, source_id))

        source_distribution[source_type] = (
            source_distribution.get(source_type, 0) + 1
        )

    return {
        "total_chunks": len(chunks),
        "total_sources": len(sources),
        "total_tokens": sum(token_counts),
        "average_tokens": round(
            sum(token_counts) / len(chunks),
            2
        ),
        "min_tokens": min(token_counts),
        "max_tokens": max(token_counts),
        "source_distribution": source_distribution
    }