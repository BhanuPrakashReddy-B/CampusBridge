import json

from unittest.mock import patch

import pytest

from src.services.gemini_service import (
    GeminiServiceError
)

from src.resume_analyzer.recommendations import (
    generate_local_feedback,
    build_recommendation_prompt,
    parse_ai_response,
    generate_recommendations
)


MODULE = "src.resume_analyzer.recommendations"


@pytest.fixture
def analysis_data():

    return {

        "skill_result": {

            "skill_match_score": 75,

            "matched_skills": [
                "Python",
                "Machine Learning",
                "SQL"
            ],

            "missing_skills": [
                "Docker"
            ]
        },

        "semantic_result": {

            "semantic_similarity_score": 80
        },

        "completeness_result": {

            "completeness_score": 100,

            "present_sections": [
                "skills",
                "education",
                "projects"
            ],

            "missing_sections": []
        },

        "score_result": {

            "overall_score": 80.5,

            "match_level": "good",

            "component_scores": {
                "skill_match": 75
            }
        }
    }


def create_ai_response():

    return {

        "text": json.dumps({

            "summary": "Good technical alignment.",

            "recommendations": [
                "Improve project descriptions."
            ],

            "learning_priorities": [
                "Docker"
            ]
        }),

        "model": "test-model",

        "fallback_used": False,

        "usage": {}
    }


def test_local_feedback(analysis_data):

    result = generate_local_feedback(

        analysis_data["skill_result"],

        analysis_data["semantic_result"],

        analysis_data["completeness_result"]
    )

    assert result["strengths"]

    assert result["weaknesses"]

    assert result["recommendations"]


def test_missing_sections_feedback(analysis_data):

    analysis_data["completeness_result"][
        "missing_sections"
    ] = ["education"]

    analysis_data["completeness_result"][
        "completeness_score"
    ] = 70

    result = generate_local_feedback(

        analysis_data["skill_result"],

        analysis_data["semantic_result"],

        analysis_data["completeness_result"]
    )

    assert any(

        "education" in weakness.lower()

        for weakness in result["weaknesses"]
    )


def test_build_prompt(analysis_data):

    prompt = build_recommendation_prompt(
        **analysis_data
    )

    assert "Python" in prompt

    assert "Docker" in prompt

    assert "80.5" in prompt


def test_parse_valid_json():

    response = create_ai_response()

    result = parse_ai_response(
        response["text"]
    )

    assert result["summary"] == (
        "Good technical alignment."
    )


def test_parse_markdown_json():

    response = create_ai_response()

    text = (

        "```json\n"

        + response["text"]

        + "\n```"
    )

    result = parse_ai_response(text)

    assert result["recommendations"]


def test_invalid_json():

    with pytest.raises(ValueError):

        parse_ai_response(
            "This is not JSON"
        )


def test_missing_response_fields():

    with pytest.raises(ValueError):

        parse_ai_response("{}")


def test_invalid_recommendations():

    text = json.dumps({

        "summary": "Test",

        "recommendations": "Not a list",

        "learning_priorities": []
    })

    with pytest.raises(ValueError):

        parse_ai_response(text)


def test_ai_disabled(analysis_data):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = generate_recommendations(

            **analysis_data,

            use_ai=False
        )

        assert result["ai_generated"] is False

        assert result["ai_status"] == "disabled"

        mock_generate.assert_not_called()


def test_successful_ai_recommendations(analysis_data):

    with patch(

        f"{MODULE}.generate_response",

        return_value=create_ai_response()

    ):

        result = generate_recommendations(
            **analysis_data
        )

        assert result["ai_generated"] is True

        assert result["ai_status"] == "success"

        assert result["ai_feedback"]["model"] == (
            "test-model"
        )


def test_gemini_unavailable(analysis_data):

    with patch(

        f"{MODULE}.generate_response",

        side_effect=GeminiServiceError(
            "Quota exhausted"
        )

    ):

        result = generate_recommendations(
            **analysis_data
        )

        assert result["ai_generated"] is False

        assert result["ai_status"] == "unavailable"

        assert result["recommendations"]


def test_invalid_gemini_response(analysis_data):

    with patch(

        f"{MODULE}.generate_response",

        return_value={
            "text": "Invalid JSON"
        }

    ):

        result = generate_recommendations(
            **analysis_data
        )

        assert result["ai_generated"] is False

        assert result["recommendations"]