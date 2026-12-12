import json
import logging

from src.services.gemini_service import (
    generate_response,
    GeminiServiceError
)


logger = logging.getLogger(__name__)


SYSTEM_INSTRUCTION = """
You are an experienced technical recruiter and career mentor
helping university students improve their resumes.

Analyze the provided structured resume assessment.

Rules:
1. Base your recommendations only on the supplied information.
2. Do not invent qualifications, experience or projects.
3. Do not recommend adding skills the candidate does not possess.
4. Suggest learning missing skills when relevant.
5. Do not modify or recalculate the numerical scores.
6. Do not claim that the candidate will be selected or rejected.
7. Provide practical, specific and concise recommendations.
8. Return only a valid JSON object without Markdown formatting.

Required JSON format:

{
    "summary": "Short assessment of the resume",
    "recommendations": [
        "Actionable recommendation 1",
        "Actionable recommendation 2"
    ],
    "learning_priorities": [
        "Relevant learning priority 1",
        "Relevant learning priority 2"
    ]
}
"""


# ---------------- GENERATE LOCAL FEEDBACK ----------------

def generate_local_feedback(
    skill_result: dict,
    semantic_result: dict,
    completeness_result: dict
) -> dict:

    strengths = []

    weaknesses = []

    recommendations = []

    matched_skills = skill_result.get(
        "matched_skills",
        []
    )

    missing_skills = skill_result.get(
        "missing_skills",
        []
    )

    job_skills = skill_result.get(
        "job_skills",
        []
    )

    skill_score = skill_result.get(
        "skill_match_score",
        0
    )

    semantic_score = semantic_result[
        "semantic_similarity_score"
    ]

    completeness_score = completeness_result[
        "completeness_score"
    ]

    missing_sections = completeness_result[
        "missing_sections"
    ]

    # Skill-based feedback

    if matched_skills:

        strengths.append(

            "Recognized relevant skills: "
            + ", ".join(matched_skills[:10])
        )

    if job_skills or matched_skills or missing_skills:

        if skill_score >= 75:

            strengths.append(
                "Strong coverage of recognized job skills."
            )

        elif skill_score < 50:

            weaknesses.append(
                "Limited coverage of recognized job skills."
            )

    else:

        recommendations.append(
            "Review the job requirements manually because "
            "no supported technical skills were recognized."
        )

    if missing_skills:

        weaknesses.append(

            "Skills not detected in the resume: "
            + ", ".join(missing_skills[:10])
        )

        recommendations.append(
            "Review the missing skills and learn relevant "
            "technologies. Include them only after gaining "
            "genuine knowledge or experience."
        )

    # Semantic similarity feedback

    if semantic_score >= 75:

        strengths.append(
            "Resume content is strongly related to "
            "the job description."
        )

    elif semantic_score < 50:

        weaknesses.append(
            "Resume content has limited semantic "
            "alignment with the job description."
        )

        recommendations.append(
            "Highlight genuine projects and experience "
            "that are more relevant to the job responsibilities."
        )

    # Resume completeness feedback

    if completeness_score == 100:

        strengths.append(
            "All essential student resume sections "
            "were detected."
        )

    section_feedback = {

        "skills": (
            "Add a clearly labeled technical skills section."
        ),

        "education": (
            "Include your degree, institution and "
            "expected graduation year."
        ),

        "projects_or_experience": (
            "Include relevant academic projects, personal "
            "projects, internships or work experience."
        )
    }

    for section in missing_sections:

        weaknesses.append(

            f"Essential section not detected: "
            f"{section.replace('_', ' ')}."
        )

        if section in section_feedback:

            recommendations.append(
                section_feedback[section]
            )

    recommendations.append(
        "Use action verbs and measurable outcomes "
        "when describing genuine project achievements."
    )

    recommendations.append(
        "Keep formatting consistent and proofread "
        "the resume before applying."
    )

    return {

        "strengths": strengths,

        "weaknesses": weaknesses,

        "recommendations": recommendations
    }


# ---------------- BUILD GEMINI PROMPT ----------------

def build_recommendation_prompt(
    skill_result: dict,
    semantic_result: dict,
    completeness_result: dict,
    score_result: dict
) -> str:

    analysis_data = {

        "overall_score":
            score_result["overall_score"],

        "match_level":
            score_result["match_level"],

        "skill_match_score":
            score_result["component_scores"]["skill_match"],

        "semantic_similarity_score":
            semantic_result["semantic_similarity_score"],

        "completeness_score":
            completeness_result["completeness_score"],

        "matched_skills":
            skill_result.get("matched_skills", []),

        "missing_skills":
            skill_result.get("missing_skills", []),

        "detected_sections":
            completeness_result["present_sections"],

        "missing_sections":
            completeness_result["missing_sections"]
    }

    return (

        "Analyze the following resume assessment and "
        "provide actionable improvement recommendations.\n\n"

        + json.dumps(
            analysis_data,
            indent=2,
            ensure_ascii=False
        )
    )


# ---------------- VALIDATE STRING LIST ----------------

def validate_string_list(
    values,
    field_name: str
) -> list[str]:

    if not isinstance(values, list):

        raise ValueError(
            f"{field_name} must be a list"
        )

    if any(

        not isinstance(value, str)

        or not value.strip()

        for value in values
    ):

        raise ValueError(
            f"{field_name} must contain non-empty strings"
        )

    return list(
        dict.fromkeys(
            value.strip()
            for value in values
        )
    )


# ---------------- PARSE GEMINI RESPONSE ----------------

def parse_ai_response(text: str) -> dict:

    text = text.strip()

    # Remove Markdown fences if Gemini includes them

    if text.startswith("```"):

        lines = text.splitlines()

        if lines[-1].strip() != "```":

            raise ValueError(
                "Incomplete JSON code block"
            )

        text = "\n".join(
            lines[1:-1]
        ).strip()

    data = json.loads(text)

    if not isinstance(data, dict):

        raise ValueError(
            "AI response must be a JSON object"
        )

    summary = data.get("summary")

    if (
        not isinstance(summary, str)
        or not summary.strip()
    ):

        raise ValueError(
            "AI response is missing a valid summary"
        )

    recommendations = validate_string_list(

        data.get("recommendations"),

        "recommendations"
    )

    learning_priorities = validate_string_list(

        data.get("learning_priorities"),

        "learning_priorities"
    )

    if not recommendations:

        raise ValueError(
            "AI response contains no recommendations"
        )

    return {

        "summary": summary.strip(),

        "recommendations": recommendations[:8],

        "learning_priorities": learning_priorities[:8]
    }


# ---------------- GENERATE AI RECOMMENDATIONS ----------------

def generate_ai_recommendations(
    skill_result: dict,
    semantic_result: dict,
    completeness_result: dict,
    score_result: dict
) -> dict:

    prompt = build_recommendation_prompt(

        skill_result,

        semantic_result,

        completeness_result,

        score_result
    )

    response = generate_response(

        prompt=prompt,

        system_instruction=SYSTEM_INSTRUCTION
    )

    parsed_response = parse_ai_response(
        response["text"]
    )

    return {

        **parsed_response,

        "model": response["model"],

        "fallback_model_used":
            response["fallback_used"],

        "usage": response.get("usage", {})
    }


# ---------------- GENERATE COMPLETE RECOMMENDATIONS ----------------

def generate_recommendations(
    skill_result: dict,
    semantic_result: dict,
    completeness_result: dict,
    score_result: dict,
    use_ai: bool = True
) -> dict:

    local_feedback = generate_local_feedback(

        skill_result,

        semantic_result,

        completeness_result
    )

    result = {

        **local_feedback,

        "ai_generated": False,

        "ai_status": "disabled",

        "ai_feedback": None
    }

    if not use_ai:

        return result

    try:

        ai_feedback = generate_ai_recommendations(

            skill_result,

            semantic_result,

            completeness_result,

            score_result
        )

        result["ai_generated"] = True

        result["ai_status"] = "success"

        result["ai_feedback"] = ai_feedback

    except (
        GeminiServiceError,
        ValueError
    ) as error:

        logger.warning(

            "AI recommendations unavailable: %s",

            type(error).__name__
        )

        result["ai_status"] = "unavailable"

    return result