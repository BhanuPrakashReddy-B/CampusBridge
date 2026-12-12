from src.resume_analyzer.skill_extractor import (
    extract_skills,
    extract_skill_details,
    group_skills,
    get_skill_patterns
)


# ---------------- BASIC EXTRACTION ----------------

def test_basic_skill_extraction():

    text = "Python, Java, MongoDB"

    skills = extract_skills(text)

    assert set(skills) == {
        "Python",
        "Java",
        "MongoDB"
    }


# ---------------- CASE INSENSITIVE MATCHING ----------------

def test_case_insensitive():

    text = "PYTHON, react, MONGODB"

    skills = extract_skills(text)

    assert set(skills) == {
        "Python",
        "React",
        "MongoDB"
    }


# ---------------- SKILL ALIASES ----------------

def test_skill_aliases():

    text = "ReactJS, sklearn, nodejs"

    skills = extract_skills(text)

    assert set(skills) == {
        "React",
        "Scikit-learn",
        "Node.js"
    }


# ---------------- DUPLICATE PREVENTION ----------------

def test_duplicate_skills():

    text = "Python python PYTHON"

    skills = extract_skills(text)

    assert skills == ["Python"]


# ---------------- WORD BOUNDARIES ----------------

def test_word_boundaries():

    skills = extract_skills("JavaScript")

    assert "JavaScript" in skills

    assert "Java" not in skills


# ---------------- SPECIAL CHARACTERS ----------------

def test_special_character_skills():

    text = "C++, C#, Node.js, ASP.NET, CI/CD"

    skills = extract_skills(text)

    assert set(skills) == {
        "C++",
        "C#",
        "Node.js",
        "ASP.NET",
        "CI/CD"
    }


# ---------------- MULTI-WORD SKILLS ----------------

def test_multiword_skills():

    text = "Machine    Learning and Deep Learning"

    skills = extract_skills(text)

    assert "Machine Learning" in skills

    assert "Deep Learning" in skills


# ---------------- GENERATIVE AI SKILLS ----------------

def test_genai_skills():

    text = """
    Generative AI, LangChain, RAG,
    Sentence Transformers, ChromaDB
    """

    skills = extract_skills(text)

    assert set(skills) == {
        "Generative AI",
        "LangChain",
        "RAG",
        "Sentence Transformers",
        "ChromaDB"
    }


# ---------------- CATEGORY GROUPING ----------------

def test_group_skills():

    result = group_skills([
        "Python",
        "React",
        "MongoDB"
    ])

    assert result["programming_languages"] == [
        "Python"
    ]

    assert result["frontend_development"] == [
        "React"
    ]

    assert result["databases"] == [
        "MongoDB"
    ]


# ---------------- SKILL DETAILS ----------------

def test_skill_details():

    result = extract_skill_details(
        "Python and React"
    )

    assert result["total_skills"] == 2

    assert "Python" in result["skills"]

    assert "React" in result["skills"]

    assert "programming_languages" in (
        result["categorized_skills"]
    )


# ---------------- PATTERN CACHING ----------------

def test_pattern_caching():

    first = get_skill_patterns()

    second = get_skill_patterns()

    assert first is second


# ---------------- EMPTY TEXT ----------------

def test_empty_text():

    assert extract_skills("") == []


# ---------------- NO RECOGNIZED SKILLS ----------------

def test_no_skills():

    text = "A motivated and hardworking student"

    assert extract_skills(text) == []