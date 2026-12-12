import math


SCORE_WEIGHTS = {
    "skill_match": 0.50,
    "semantic_similarity": 0.35,
    "completeness": 0.15
}


SECTION_ALIASES = {
    "skills": [
        "skills",
        "technical_skills"
    ],

    "education": [
        "education",
        "academic_background"
    ],

    "projects": [
        "projects",
        "academic_projects",
        "personal_projects"
    ],

    "experience": [
        "experience",
        "work_experience",
        "professional_experience",
        "internships"
    ],

    "summary": [
        "summary",
        "objective",
        "professional_summary"
    ],

    "certifications": [
        "certifications",
        "certificates"
    ],

    "achievements": [
        "achievements",
        "awards"
    ]
}


# ---------------- CHECK SECTION CONTENT ----------------

def has_content(content) -> bool:

    if isinstance(content, str):

        return bool(content.strip())

    if isinstance(content, (list, tuple)):

        return any(
            has_content(item)
            for item in content
        )

    return False


# ---------------- NORMALIZE SECTION NAMES ----------------

def normalize_sections(sections: dict) -> dict:

    normalized = {}

    for name, content in sections.items():

        name = (
            name.strip()
            .lower()
            .replace(" ", "_")
            .replace("-", "_")
        )

        normalized[name] = content

    return normalized


# ---------------- CHECK SECTION PRESENCE ----------------

def check_section(
    sections: dict,
    section_name: str
) -> bool:

    aliases = SECTION_ALIASES.get(
        section_name,
        [section_name]
    )

    return any(

        has_content(
            sections.get(alias)
        )

        for alias in aliases
    )


# ---------------- ANALYZE RESUME COMPLETENESS ----------------

def analyze_completeness(
    sections: dict
) -> dict:

    sections = normalize_sections(sections)

    section_status = {

        section: check_section(
            sections,
            section
        )

        for section in SECTION_ALIASES
    }

    score = 0

    if section_status["skills"]:

        score += 30

    if section_status["education"]:

        score += 30

    if (
        section_status["projects"]
        or section_status["experience"]
    ):

        score += 40

    present_sections = [

        section

        for section, present in section_status.items()

        if present
    ]

    missing_sections = []

    if not section_status["skills"]:

        missing_sections.append("skills")

    if not section_status["education"]:

        missing_sections.append("education")

    if not (
        section_status["projects"]
        or section_status["experience"]
    ):

        missing_sections.append(
            "projects_or_experience"
        )

    return {

        "completeness_score": float(score),

        "section_status": section_status,

        "present_sections": present_sections,

        "missing_sections": missing_sections,

        "total_detected_sections":
            len(present_sections)
    }


# ---------------- VALIDATE SCORE ----------------

def validate_score(score: float) -> float:

    score = float(score)

    if not math.isfinite(score):

        raise ValueError(
            "Score must be a finite number"
        )

    if not 0 <= score <= 100:

        raise ValueError(
            "Score must be between 0 and 100"
        )

    return score


# ---------------- GET MATCH LEVEL ----------------

def get_match_level(score: float) -> str:

    if score >= 85:

        return "excellent"

    if score >= 70:

        return "good"

    if score >= 50:

        return "moderate"

    return "needs_improvement"


# ---------------- CALCULATE OVERALL SCORE ----------------

def calculate_overall_score(
    skill_score: float | None,
    semantic_score: float,
    completeness_score: float
) -> dict:

    scores = {

        "skill_match": skill_score,

        "semantic_similarity": validate_score(
            semantic_score
        ),

        "completeness": validate_score(
            completeness_score
        )
    }

    if skill_score is not None:

        scores["skill_match"] = validate_score(
            skill_score
        )

    active_weights = {

        component: weight

        for component, weight in SCORE_WEIGHTS.items()

        if scores[component] is not None
    }

    total_weight = sum(
        active_weights.values()
    )

    normalized_weights = {

        component: weight / total_weight

        for component, weight in active_weights.items()
    }

    contributions = {

        component: round(
            scores[component] * weight,
            4
        )

        for component, weight in normalized_weights.items()
    }

    overall_score = round(

        sum(
            scores[component] * weight

            for component, weight
            in normalized_weights.items()
        ),

        2
    )

    return {

        "overall_score": overall_score,

        "match_level": get_match_level(
            overall_score
        ),

        "component_scores": scores,

        "weights": {

            component: round(weight, 4)

            for component, weight
            in normalized_weights.items()
        },

        "contributions": contributions
    }