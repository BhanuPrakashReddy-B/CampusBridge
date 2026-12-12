import pytest

from src.resume_analyzer.scorer import (
    analyze_completeness,
    calculate_overall_score,
    validate_score,
    get_match_level
)


def test_complete_student_resume():

    sections = {

        "skills": "Python, SQL",

        "education": "B.Tech Computer Science",

        "projects": "Machine Learning project"
    }

    result = analyze_completeness(sections)

    assert result["completeness_score"] == 100

    assert result["missing_sections"] == []


def test_experience_instead_of_projects():

    sections = {

        "skills": "Python",

        "education": "B.Tech",

        "experience": "Software development internship"
    }

    result = analyze_completeness(sections)

    assert result["completeness_score"] == 100


def test_partial_resume():

    sections = {

        "skills": "Python",

        "education": "B.Tech"
    }

    result = analyze_completeness(sections)

    assert result["completeness_score"] == 60

    assert "projects_or_experience" in (
        result["missing_sections"]
    )


def test_empty_resume_sections():

    result = analyze_completeness({})

    assert result["completeness_score"] == 0

    assert len(result["missing_sections"]) == 3


def test_section_aliases():

    sections = {

        "Technical Skills": "Python",

        "Education": "B.Tech",

        "Personal Projects": "Spam classifier"
    }

    result = analyze_completeness(sections)

    assert result["completeness_score"] == 100


def test_empty_section_content():

    sections = {

        "skills": "   ",

        "education": [],

        "projects": ""
    }

    result = analyze_completeness(sections)

    assert result["completeness_score"] == 0


def test_overall_score():

    result = calculate_overall_score(

        skill_score=80,

        semantic_score=75,

        completeness_score=90
    )

    assert result["overall_score"] == 79.75

    assert result["match_level"] == "good"


def test_perfect_score():

    result = calculate_overall_score(
        100,
        100,
        100
    )

    assert result["overall_score"] == 100


def test_zero_score():

    result = calculate_overall_score(
        0,
        0,
        0
    )

    assert result["overall_score"] == 0


def test_unavailable_skill_score():

    result = calculate_overall_score(

        skill_score=None,

        semantic_score=75,

        completeness_score=90
    )

    assert result["overall_score"] == 79.5

    assert result["weights"] == {

        "semantic_similarity": 0.7,

        "completeness": 0.3
    }


def test_invalid_scores():

    for score in [-10, 110, float("nan")]:

        with pytest.raises(ValueError):

            validate_score(score)


def test_match_levels():

    assert get_match_level(90) == "excellent"

    assert get_match_level(75) == "good"

    assert get_match_level(60) == "moderate"

    assert get_match_level(30) == "needs_improvement"