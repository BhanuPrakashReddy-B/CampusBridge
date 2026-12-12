import pytest

from src.resume_analyzer.skill_matcher import (
    calculate_skill_score,
    compare_skills,
    calculate_category_scores,
    analyze_skill_match
)

from config.config import (
    MAX_JOB_DESCRIPTION_LENGTH
)


# ---------------- SKILL SCORE ----------------

def test_calculate_skill_score():

    assert calculate_skill_score(3, 4) == 75.0

    assert calculate_skill_score(2, 3) == 66.67


# ---------------- PERFECT MATCH ----------------

def test_perfect_match():

    result = compare_skills(
        ["Python", "SQL"],
        ["Python", "SQL"]
    )

    assert result["skill_match_score"] == 100.0

    assert result["missing_skills"] == []


# ---------------- PARTIAL MATCH ----------------

def test_partial_match():

    result = compare_skills(
        ["Python", "SQL", "React"],
        ["Python", "SQL", "Docker", "AWS"]
    )

    assert result["skill_match_score"] == 50.0

    assert set(result["matched_skills"]) == {
        "Python",
        "SQL"
    }

    assert set(result["missing_skills"]) == {
        "Docker",
        "AWS"
    }

    assert result["additional_skills"] == [
        "React"
    ]


# ---------------- NO MATCH ----------------

def test_no_match():

    result = compare_skills(
        ["React", "MongoDB"],
        ["Python", "Docker"]
    )

    assert result["skill_match_score"] == 0.0

    assert result["matched_skills"] == []


# ---------------- NO REQUIRED SKILLS ----------------

def test_no_required_skills():

    result = compare_skills(
        ["Python"],
        []
    )

    assert result["skill_match_score"] is None


# ---------------- DUPLICATE SKILLS ----------------

def test_duplicate_skills():

    result = compare_skills(
        ["Python", "Python", "SQL"],
        ["Python", "SQL", "SQL"]
    )

    assert result["skill_match_score"] == 100.0

    assert result["total_resume_skills"] == 2

    assert result["total_required_skills"] == 2


# ---------------- CATEGORY SCORES ----------------

def test_category_scores():

    result = calculate_category_scores(
        ["Python", "React"],
        ["Python", "Java", "React"]
    )

    assert result["programming_languages"]["score"] == 50.0

    assert result["frontend_development"]["score"] == 100.0


# ---------------- COMPLETE SKILL ANALYSIS ----------------

def test_analyze_skill_match():

    resume = """
    Python, Machine Learning, sklearn,
    Pandas, SQL, React
    """

    job_description = """
    Required skills:
    Python, Machine Learning,
    Scikit-learn, Pandas, SQL, Docker
    """

    result = analyze_skill_match(
        resume,
        job_description
    )

    assert result["matched_count"] == 5

    assert result["total_required_skills"] == 6

    assert result["skill_match_score"] == 83.33

    assert result["missing_skills"] == [
        "Docker"
    ]

    assert result["additional_skills"] == [
        "React"
    ]


# ---------------- EMPTY RESUME ----------------

def test_empty_resume():

    with pytest.raises(
        ValueError,
        match="Resume text cannot be empty"
    ):

        analyze_skill_match(
            "",
            "Python and SQL"
        )


# ---------------- EMPTY JOB DESCRIPTION ----------------

def test_empty_job_description():

    with pytest.raises(ValueError):

        analyze_skill_match(
            "Python and SQL",
            "   "
        )


# ---------------- JOB DESCRIPTION LIMIT ----------------

def test_job_description_limit():

    with pytest.raises(
        ValueError,
        match="Job description cannot exceed"
    ):

        analyze_skill_match(
            "Python",
            "x" * (MAX_JOB_DESCRIPTION_LENGTH + 1)
        )


# ---------------- NO RECOGNIZED JOB SKILLS ----------------

def test_no_recognized_job_skills():

    result = analyze_skill_match(
        "Python",
        "Looking for a motivated candidate"
    )

    assert result["skill_match_score"] is None

    assert len(result["warnings"]) > 0


# ---------------- INVALID SKILL COUNTS ----------------

def test_invalid_skill_counts():

    with pytest.raises(ValueError):

        calculate_skill_score(5, 3)

    with pytest.raises(ValueError):

        calculate_skill_score(-1, 3)