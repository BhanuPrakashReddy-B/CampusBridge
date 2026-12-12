from src.resume_analyzer.preprocessing import clean_text
from langchain_text_splitters import RecursiveCharacterTextSplitter

DEFAULT_CHUNK_SIZE = 200
DEFAULT_CHUNK_OVERLAP = 30


def count_tokens(text: str) -> int:
    # Approximate token count; no remote tokenizer requests.
    return (len(text) + 3) // 4


def split_text_into_chunks(text: str, chunk_size: int = DEFAULT_CHUNK_SIZE,
                           chunk_overlap: int = DEFAULT_CHUNK_OVERLAP) -> list[str]:
    text = clean_text(text)
    if not text:
        return []
    if not 0 < chunk_size <= 254 or not 0 <= chunk_overlap < chunk_size:
        raise ValueError("Invalid chunk configuration")
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size * 4, chunk_overlap=chunk_overlap * 4,
        separators=["\n\n", "\n", ". ", " ", ""], length_function=len
    )
    return splitter.split_text(text)
