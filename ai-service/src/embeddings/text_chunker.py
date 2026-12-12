from src.embeddings.embedding import (
    get_embedding_model
)

from src.resume_analyzer.preprocessing import (
    clean_text
)


DEFAULT_CHUNK_SIZE = 200

DEFAULT_CHUNK_OVERLAP = 30


# ---------------- SPLIT TEXT INTO CHUNKS ----------------

def split_text_into_chunks(
    text: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP
) -> list[str]:

    text = clean_text(text)

    if not text:
        return []

    if chunk_size <= 0:
        raise ValueError("Chunk size must be positive")

    if not 0 <= chunk_overlap < chunk_size:

        raise ValueError(
            "Chunk overlap must be smaller than chunk size"
        )

    model = get_embedding_model()

    tokenizer = model.tokenizer

    special_tokens = tokenizer.num_special_tokens_to_add(
        pair=False
    )

    max_chunk_size = (
        model.max_seq_length - special_tokens
    )

    if chunk_size > max_chunk_size:

        raise ValueError(
            f"Chunk size cannot exceed {max_chunk_size} tokens"
        )

    token_ids = tokenizer.encode(
        text,
        add_special_tokens=False,
        truncation=False,
        verbose=False
    )

    if len(token_ids) <= chunk_size:

        return [text]

    chunks = []

    start = 0

    while start < len(token_ids):

        end = min(
            start + chunk_size,
            len(token_ids)
        )

        chunk_tokens = token_ids[start:end]

        chunk_text = tokenizer.decode(
            chunk_tokens,
            skip_special_tokens=True,
            clean_up_tokenization_spaces=True
        ).strip()

        if chunk_text:
            chunks.append(chunk_text)

        if end == len(token_ids):
            break

        start = end - chunk_overlap

    return chunks


# ---------------- COUNT TOKENS ----------------

def count_tokens(text: str) -> int:

    if not text.strip():
        return 0

    model = get_embedding_model()

    token_ids = model.tokenizer.encode(
        text,
        add_special_tokens=False,
        truncation=False,
        verbose=False
    )

    return len(token_ids)