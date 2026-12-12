from unittest.mock import patch

import pytest

from src.resume_analyzer.analyzer import (
    analyze_resume_text,
    analyze_resume,
    get_effective_skill_score
)


MODULE = "src.resume_analyzer.analyzer"


SAMPLE_RESUME = """
Education
B.Tech Computer Science and Engineering

Skills
Python, Machine Learning, SQL, Scikit-learn

Projects
Developed a spam classification system using
machine learning and Python.

Built a credit risk prediction model using
classification algorithms.
"""


SAMPLE_JOB = """
Machine Learning Intern

Required Skills:
Python, Machine Learning, SQL, Docker

Responsibilities:
Develop predictive models and classification
systems using Python.
"""


def test_complete_resume_analysis():

    result = analyze_resume_text(

        SAMPLE_RESUME,

        SAMPLE_JOB,

        use_ai=False
    )

    assert result["success"] is True

    analysis = result["analysis"]

    assert 0 <= analysis["scoring"][
        "overall_score"
    ] <= 100

    assert "Python" in analysis["skills"][
        "matched_skills"
    ]

    assert "Docker" in analysis["skills"][
        "missing_skills"
    ]

    assert analysis["feedback"][
        "ai_generated"
    ] is False


def test_resume_completeness():

    result = analyze_resume_text(

        SAMPLE_RESUME,

        SAMPLE_JOB,

        use_ai=False
    )

    assert result["analysis"]["completeness"][
        "completeness_score"
    ] == 100


def test_empty_resume():

    with pytest.raises(ValueError):

        analyze_resume_text(

            "",

            SAMPLE_JOB,

            use_ai=False
        )


def test_empty_job_description():

    with pytest.raises(ValueError):

        analyze_resume_text(

            SAMPLE_RESUME,

            "",

            use_ai=False
        )


def test_effective_skill_score():

    result = get_effective_skill_score({

        "matched_skills": ["Python"],

        "missing_skills": ["Docker"],

        "skill_match_score": 50
    })

    assert result == 50


def test_no_recognized_skills():

    result = get_effective_skill_score({

        "matched_skills": [],

        "missing_skills": [],

        "skill_match_score": 0
    })

    assert result is None


def test_zero_skill_match():

    result = get_effective_skill_score({

        "matched_skills": [],

        "missing_skills": ["Docker"],

        "skill_match_score": 0
    })

    assert result == 0


def test_pdf_analysis():

    with patch(

        f"{MODULE}.load_pdf",

        return_value={
            "text": SAMPLE_RESUME
        }

    ):

        result = analyze_resume(

            "sample_resume.pdf",

            SAMPLE_JOB,

            use_ai=False
        )

        assert result["success"] is True

        assert result["resume"]["filename"] == (
            "sample_resume.pdf"
        )