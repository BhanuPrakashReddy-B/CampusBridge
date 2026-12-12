from pathlib import Path

from src.resume_analyzer.pdf_loader import (
    load_pdf
)

from src.resume_analyzer.preprocessing import (
    preprocess_resume,
    preprocess_job_description
)

from src.resume_analyzer.skill_matcher import (
    analyze_skill_match
)

from src.resume_analyzer.similarity import (
    analyze_semantic_similarity
)

from src.resume_analyzer.scorer import (
    analyze_completeness,
    calculate_overall_score
)

from src.resume_analyzer.recommendations import (
    generate_recommendations
)

from config.config import (
    MAX_JOB_DESCRIPTION_LENGTH
)


# ---------------- GET EFFECTIVE SKILL SCORE ----------------

def get_effective_skill_score(
    skill_result: dict
) -> float | None:

    matched_skills = skill_result.get(
        "matched_skills",
        []
    )

    missing_skills = skill_result.get(
        "missing_skills",
        []
    )

    if not matched_skills and not missing_skills:

        return None

    return skill_result[
        "skill_match_score"
    ]


# ---------------- ANALYZE RESUME TEXT ----------------

def analyze_resume_text(
    resume_text: str,
    job_description: str,
    use_ai: bool = True
) -> dict:

    if len(job_description) > MAX_JOB_DESCRIPTION_LENGTH:

        raise ValueError(

            "Job description cannot exceed "

            f"{MAX_JOB_DESCRIPTION_LENGTH} characters"
        )

    # Step 1: Preprocess resume and job description

    processed_resume = preprocess_resume(
        resume_text
    )

    cleaned_resume = processed_resume[
        "cleaned_text"
    ]

    cleaned_job = preprocess_job_description(
        job_description
    )

    # Step 2: Analyze technical skills

    skill_result = analyze_skill_match(

        cleaned_resume,

        cleaned_job
    )

    # Step 3: Analyze semantic similarity

    semantic_result = analyze_semantic_similarity(

        cleaned_resume,

        cleaned_job
    )

    # Step 4: Analyze resume completeness

    completeness_result = analyze_completeness(

        processed_resume["sections"]
    )

    # Step 5: Calculate overall score

    skill_score = get_effective_skill_score(
        skill_result
    )

    score_result = calculate_overall_score(

        skill_score=skill_score,

        semantic_score=semantic_result[
            "semantic_similarity_score"
        ],

        completeness_score=completeness_result[
            "completeness_score"
        ]
    )

    # Step 6: Generate recommendations

    feedback = generate_recommendations(

        skill_result=skill_result,

        semantic_result=semantic_result,

        completeness_result=completeness_result,

        score_result=score_result,

        use_ai=use_ai
    )

    # Step 7: Build final response

    return {

        "success": True,

        "message": "Resume analyzed successfully",

        "analysis": {

            "scoring": score_result,

            "skills": skill_result,

            "semantic_similarity": semantic_result,

            "completeness": completeness_result,

            "feedback": feedback
        }
    }


# ---------------- ANALYZE RESUME PDF ----------------

def analyze_resume(
    file_path: str | Path,
    job_description: str,
    use_ai: bool = True
) -> dict:

    pdf_data = load_pdf(
        file_path
    )

    result = analyze_resume_text(

        resume_text=pdf_data["text"],

        job_description=job_description,

        use_ai=use_ai
    )

    result["resume"] = {

        "filename": Path(file_path).name
    }

    return result