from src.resume_analyzer.skill_extractor import (
    extract_skills,
    group_skills
)

from src.resume_analyzer.preprocessing import (
    preprocess_job_description
)

from config.config import (
    MAX_JOB_DESCRIPTION_LENGTH
)


# ---------------- CALCULATE SKILL SCORE ----------------

def calculate_skill_score(
    matched_count: int,
    required_count: int
) -> float | None:

    if matched_count < 0 or required_count < 0:
        raise ValueError("Skill counts cannot be negative")

    if matched_count > required_count:
        raise ValueError(
            "Matched skills cannot exceed required skills"
        )

    if required_count == 0:
        return None

    score = (
        matched_count / required_count
    ) * 100

    return round(score, 2)


# ---------------- COMPARE SKILL SETS ----------------

def compare_skills(
    resume_skills: list[str],
    required_skills: list[str]
) -> dict:

    resume_set = set(resume_skills)

    required_set = set(required_skills)

    matched_skills = sorted(
        resume_set.intersection(required_set),
        key=str.casefold
    )

    missing_skills = sorted(
        required_set.difference(resume_set),
        key=str.casefold
    )

    additional_skills = sorted(
        resume_set.difference(required_set),
        key=str.casefold
    )

    skill_score = calculate_skill_score(
        len(matched_skills),
        len(required_set)
    )

    return {
        "skill_match_score": skill_score,

        "matched_skills": matched_skills,

        "missing_skills": missing_skills,

        "additional_skills": additional_skills,

        "matched_count": len(matched_skills),

        "missing_count": len(missing_skills),

        "additional_count": len(additional_skills),

        "total_resume_skills": len(resume_set),

        "total_required_skills": len(required_set)
    }


# ---------------- CATEGORY-WISE MATCHING ----------------

def calculate_category_scores(
    resume_skills: list[str],
    required_skills: list[str]
) -> dict:

    resume_set = set(resume_skills)

    required_categories = group_skills(
        required_skills
    )

    category_scores = {}

    for category, skills in required_categories.items():

        required_set = set(skills)

        matched = resume_set.intersection(
            required_set
        )

        missing = required_set.difference(
            resume_set
        )

        category_scores[category] = {

            "score": calculate_skill_score(
                len(matched),
                len(required_set)
            ),

            "matched_skills": sorted(
                matched,
                key=str.casefold
            ),

            "missing_skills": sorted(
                missing,
                key=str.casefold
            ),

            "matched_count": len(matched),

            "required_count": len(required_set)
        }

    return category_scores


# ---------------- ANALYZE SKILL MATCH ----------------

def analyze_skill_match(
    resume_text: str,
    job_description: str
) -> dict:

    if not resume_text.strip():
        raise ValueError("Resume text cannot be empty")

    if len(job_description) > MAX_JOB_DESCRIPTION_LENGTH:

        raise ValueError(
            "Job description cannot exceed "
            f"{MAX_JOB_DESCRIPTION_LENGTH} characters"
        )

    job_description = preprocess_job_description(
        job_description
    )

    resume_skills = extract_skills(
        resume_text
    )

    required_skills = extract_skills(
        job_description
    )

    comparison = compare_skills(
        resume_skills,
        required_skills
    )

    category_scores = calculate_category_scores(
        resume_skills,
        required_skills
    )

    warnings = []

    if not resume_skills:

        warnings.append(
            "No recognized technical skills found in the resume"
        )

    if not required_skills:

        warnings.append(
            "No recognized technical skills found "
            "in the job description"
        )

    return {
        **comparison,

        "resume_skills": resume_skills,

        "required_skills": required_skills,

        "resume_skill_categories": group_skills(
            resume_skills
        ),

        "required_skill_categories": group_skills(
            required_skills
        ),

        "category_scores": category_scores,

        "warnings": warnings
    }