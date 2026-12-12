import numpy as np
import pytest

from src.resume_analyzer.similarity import (
    calculate_similarity_matrix,
    similarity_to_score,
    get_best_matches,
    get_similarity_level,
    analyze_semantic_similarity
)


# ---------------- IDENTICAL VECTORS ----------------

def test_identical_vectors():

    resume = np.array([
        [1.0, 0.0]
    ])

    job = np.array([
        [1.0, 0.0]
    ])

    matrix = calculate_similarity_matrix(
        resume,
        job
    )

    assert np.isclose(
        matrix[0][0],
        1.0
    )


# ---------------- ORTHOGONAL VECTORS ----------------

def test_orthogonal_vectors():

    resume = np.array([
        [1.0, 0.0]
    ])

    job = np.array([
        [0.0, 1.0]
    ])

    matrix = calculate_similarity_matrix(
        resume,
        job
    )

    assert np.isclose(
        matrix[0][0],
        0.0
    )


# ---------------- SIMILARITY MATRIX SHAPE ----------------

def test_matrix_shape():

    resume = np.array([
        [1.0, 0.0],
        [0.0, 1.0],
        [1.0, 1.0]
    ])

    job = np.array([
        [1.0, 0.0],
        [0.0, 1.0]
    ])

    matrix = calculate_similarity_matrix(
        resume,
        job
    )

    assert matrix.shape == (2, 3)


# ---------------- INVALID DIMENSIONS ----------------

def test_invalid_dimensions():

    resume = np.array([
        [1.0, 0.0]
    ])

    job = np.array([
        [1.0, 0.0, 0.0]
    ])

    with pytest.raises(ValueError):

        calculate_similarity_matrix(
            resume,
            job
        )


# ---------------- SIMILARITY SCORE ----------------

def test_similarity_score():

    assert similarity_to_score(0.75) == 75.0

    assert similarity_to_score(1.0) == 100.0

    assert similarity_to_score(-0.5) == 0.0


# ---------------- BEST MATCHES ----------------

def test_best_matches():

    matrix = np.array([
        [0.8, 0.3],
        [0.2, 0.9]
    ])

    resume_chunks = [
        "Machine Learning",
        "Web Development"
    ]

    job_chunks = [
        "Predictive Modeling",
        "Frontend Development"
    ]

    matches = get_best_matches(
        matrix,
        resume_chunks,
        job_chunks
    )

    assert len(matches) == 2

    assert matches[0]["resume_chunk_number"] == 1

    assert matches[1]["resume_chunk_number"] == 2

    assert matches[0]["similarity_score"] == 80.0

    assert matches[1]["similarity_score"] == 90.0


# ---------------- SIMILARITY LEVELS ----------------

def test_similarity_levels():

    assert get_similarity_level(85) == "high"

    assert get_similarity_level(60) == "moderate"

    assert get_similarity_level(35) == "low"

    assert get_similarity_level(10) == "very_low"


# ---------------- IDENTICAL TEXT ----------------

def test_identical_text():

    text = (
        "Developed machine learning models "
        "using Python and Scikit-learn."
    )

    result = analyze_semantic_similarity(
        text,
        text
    )

    assert result["semantic_similarity_score"] >= 99.0


# ---------------- RELATED VS UNRELATED TEXT ----------------

def test_related_text():

    resume = (
        "Developed machine learning models "
        "using Python for classification "
        "and regression problems."
    )

    related_job = (
        "Build predictive machine learning "
        "solutions using Python."
    )

    unrelated_job = (
        "Prepare meals and manage kitchen "
        "inventory in a restaurant."
    )

    related_result = analyze_semantic_similarity(
        resume,
        related_job
    )

    unrelated_result = analyze_semantic_similarity(
        resume,
        unrelated_job
    )

    assert (
        related_result["semantic_similarity_score"]
        >
        unrelated_result["semantic_similarity_score"]
    )


# ---------------- EMPTY RESUME ----------------

def test_empty_resume():

    with pytest.raises(ValueError):

        analyze_semantic_similarity(
            "",
            "Python developer"
        )


# ---------------- EMPTY JOB DESCRIPTION ----------------

def test_empty_job_description():

    with pytest.raises(ValueError):

        analyze_semantic_similarity(
            "Python developer",
            ""
        )


# ---------------- COMPLETE RESPONSE ----------------

def test_complete_response():

    result = analyze_semantic_similarity(
        "Python, Machine Learning and SQL",
        "Python developer with SQL knowledge"
    )

    assert 0 <= result[
        "semantic_similarity_score"
    ] <= 100

    assert result["embedding_dimension"] == 384

    assert result["resume_chunk_count"] > 0

    assert result["job_chunk_count"] > 0

    assert len(result["best_matches"]) > 0