import pytest

from src.resume_analyzer.preprocessing import (
    clean_text,
    detect_section,
    extract_sections,
    get_text_statistics,
    preprocess_resume,
    preprocess_job_description
)


# ---------------- SAMPLE RESUME ----------------

SAMPLE_RESUME = """
Bhanu Prakash Reddy

TECHNICAL SKILLS
Python, JavaScript, C++, C#, Node.js

PROJECTS
CampusBridge
Credit Risk Assessment

EDUCATION
B.Tech Computer Science and Engineering

CERTIFICATIONS
Machine Learning
"""


# ---------------- CLEAN TEXT ----------------

def test_clean_text():

    text = "Python    JavaScript\tReact"

    result = clean_text(text)

    assert result == "Python JavaScript React"


# ---------------- PRESERVE TECHNICAL SKILLS ----------------

def test_preserve_technical_skills():

    text = "C++ C# Node.js CI/CD scikit-learn"

    result = clean_text(text)

    assert result == text


# ---------------- UNICODE NORMALIZATION ----------------

def test_unicode_normalization():

    result = clean_text("Ｐｙｔｈｏｎ")

    assert result == "Python"


# ---------------- SECTION DETECTION ----------------

def test_detect_section():

    assert detect_section(
        "TECHNICAL SKILLS"
    ) == "skills"

    assert detect_section(
        "Education:"
    ) == "education"

    assert detect_section(
        "1. Projects"
    ) == "projects"

    assert detect_section(
        "Random sentence"
    ) is None


# ---------------- EXTRACT SECTIONS ----------------

def test_extract_sections():

    sections = extract_sections(
        SAMPLE_RESUME
    )

    assert "skills" in sections

    assert "projects" in sections

    assert "education" in sections

    assert "certifications" in sections

    assert "Python" in sections["skills"]

    assert "CampusBridge" in sections["projects"]


# ---------------- INLINE SECTION HEADINGS ----------------

def test_inline_headings():

    text = (
        "Skills: Python, Java, SQL\n"
        "Education: B.Tech"
    )

    sections = extract_sections(text)

    assert sections["skills"] == "Python, Java, SQL"

    assert sections["education"] == "B.Tech"


# ---------------- TEXT STATISTICS ----------------

def test_text_statistics():

    result = get_text_statistics(
        "Python Java\nMachine Learning"
    )

    assert result["word_count"] == 4

    assert result["line_count"] == 2


# ---------------- PREPROCESS RESUME ----------------

def test_preprocess_resume():

    result = preprocess_resume(
        SAMPLE_RESUME
    )

    assert result["cleaned_text"]

    assert "skills" in result["detected_sections"]

    assert "projects" in result["detected_sections"]

    assert result["statistics"]["word_count"] > 0


# ---------------- EMPTY RESUME ----------------

def test_empty_resume():

    with pytest.raises(ValueError):

        preprocess_resume("   ")


# ---------------- JOB DESCRIPTION ----------------

def test_job_description():

    text = "Required:   Python, Machine Learning"

    result = preprocess_job_description(text)

    assert result == (
        "Required: Python, Machine Learning"
    )


# ---------------- EMPTY JOB DESCRIPTION ----------------

def test_empty_job_description():

    with pytest.raises(ValueError):

        preprocess_job_description("   ")