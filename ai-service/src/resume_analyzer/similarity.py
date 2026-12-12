import numpy as np


from src.embeddings.embedding import (
    embed_texts
)

from src.embeddings.text_chunker import (
    split_text_into_chunks
)

from src.resume_analyzer.preprocessing import (
    clean_text,
    preprocess_job_description
)

from config.config import (
    MAX_JOB_DESCRIPTION_LENGTH
)


# ---------------- CALCULATE SIMILARITY MATRIX ----------------

def calculate_similarity_matrix(
    resume_embeddings: np.ndarray,
    job_embeddings: np.ndarray
) -> np.ndarray:

    resume_embeddings = np.asarray(
        resume_embeddings
    )

    job_embeddings = np.asarray(
        job_embeddings
    )

    if (
        resume_embeddings.ndim != 2
        or job_embeddings.ndim != 2
    ):

        raise ValueError(
            "Embeddings must be two-dimensional arrays"
        )

    if (
        resume_embeddings.size == 0
        or job_embeddings.size == 0
    ):

        raise ValueError(
            "Embedding arrays cannot be empty"
        )

    if (
        resume_embeddings.shape[1]
        != job_embeddings.shape[1]
    ):

        raise ValueError(
            "Embedding dimensions must match"
        )

    if not np.isfinite(job_embeddings).all() or not np.isfinite(resume_embeddings).all():
        raise ValueError("Embeddings must be finite")
    def normalize(rows):
        norms = np.linalg.norm(rows, axis=1, keepdims=True)
        return np.divide(rows, norms, out=np.zeros_like(rows, dtype=float), where=norms != 0)
    matrix = normalize(job_embeddings) @ normalize(resume_embeddings).T

    return np.clip(
        matrix,
        -1.0,
        1.0
    )


# ---------------- CONVERT SIMILARITY TO SCORE ----------------

def similarity_to_score(
    similarity: float
) -> float:

    similarity = max(
        0.0,
        min(1.0, float(similarity))
    )

    return round(
        similarity * 100,
        2
    )


# ---------------- GET BEST MATCHING CHUNKS ----------------

def get_best_matches(
    similarity_matrix: np.ndarray,
    resume_chunks: list[str],
    job_chunks: list[str]
) -> list[dict]:

    if similarity_matrix.shape != (
        len(job_chunks),
        len(resume_chunks)
    ):

        raise ValueError(
            "Similarity matrix does not match text chunks"
        )

    if not resume_chunks or not job_chunks:

        raise ValueError(
            "Resume and job chunks cannot be empty"
        )

    matches = []

    for job_index, scores in enumerate(
        similarity_matrix
    ):

        best_resume_index = int(
            np.argmax(scores)
        )

        best_similarity = float(
            scores[best_resume_index]
        )

        matches.append({

            "job_chunk_number": job_index + 1,

            "resume_chunk_number":
                best_resume_index + 1,

            "job_chunk": job_chunks[job_index],

            "resume_chunk":
                resume_chunks[best_resume_index],

            "cosine_similarity":
                round(best_similarity, 4),

            "similarity_score":
                similarity_to_score(best_similarity)
        })

    return matches


# ---------------- GET SIMILARITY LEVEL ----------------

def get_similarity_level(score: float) -> str:

    if score >= 75:
        return "high"

    if score >= 50:
        return "moderate"

    if score >= 25:
        return "low"

    return "very_low"


# ---------------- ANALYZE SEMANTIC SIMILARITY ----------------

def analyze_semantic_similarity(
    resume_text: str,
    job_description: str
) -> dict:

    resume_text = clean_text(resume_text)

    if not resume_text:

        raise ValueError(
            "Resume text cannot be empty"
        )

    if len(job_description) > MAX_JOB_DESCRIPTION_LENGTH:

        raise ValueError(
            "Job description cannot exceed "
            f"{MAX_JOB_DESCRIPTION_LENGTH} characters"
        )

    job_description = preprocess_job_description(
        job_description
    )

    # Split both documents into token-based chunks

    resume_chunks = split_text_into_chunks(
        resume_text
    )

    job_chunks = split_text_into_chunks(
        job_description
    )

    # Generate embeddings in one batch operation

    all_chunks = resume_chunks + job_chunks

    all_embeddings = embed_texts(
        all_chunks
    )

    resume_count = len(resume_chunks)

    resume_embeddings = all_embeddings[
        :resume_count
    ]

    job_embeddings = all_embeddings[
        resume_count:
    ]

    # Compare job chunks against resume chunks

    similarity_matrix = calculate_similarity_matrix(
        resume_embeddings,
        job_embeddings
    )

    # Find the best resume match for every job chunk

    best_matches = get_best_matches(
        similarity_matrix,
        resume_chunks,
        job_chunks
    )

    # Average the best cosine similarities

    best_similarities = np.max(
        similarity_matrix,
        axis=1
    )

    average_similarity = float(
        np.mean(best_similarities)
    )

    semantic_score = similarity_to_score(
        average_similarity
    )

    return {

        "semantic_similarity_score": semantic_score,

        "average_cosine_similarity":
            round(average_similarity, 4),

        "similarity_level":
            get_similarity_level(semantic_score),

        "resume_chunk_count": len(resume_chunks),

        "job_chunk_count": len(job_chunks),

        "embedding_dimension":
            int(resume_embeddings.shape[1]),

        "best_matches": best_matches
    }