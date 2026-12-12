import json

import pytest

from unittest.mock import patch

from src.generation.intent_router import (
    IntentRouter,
    IntentResult,
    detect_greeting,
    detect_signals,
    detect_knowledge_groups,
    classify_with_rules,
    classify_with_llm,
    classify_with_fallback,
    parse_router_response,
    apply_routing_safety
)


MODULE = "src.generation.intent_router"


# ---------------- FIXTURES ----------------

@pytest.fixture
def router():
    return IntentRouter()


def create_llm_response(
    intent="general",
    confidence=0.95,
    source_groups=None
):

    return {
        "success": True,
        "text": json.dumps({
            "intent": intent,
            "confidence": confidence,
            "source_groups": source_groups or [],
            "reason": "Test classification"
        })
    }


# ---------------- GREETING TESTS ----------------

@pytest.mark.parametrize(
    "query",
    [
        "Hi",
        "Hello",
        "Hey!",
        "Good morning",
        "Good afternoon",
        "Good evening",
        "How are you?",
        "Thank you",
        "Bye",
        "Okay"
    ]
)
def test_greeting_detection(query):

    result = detect_greeting(query)

    assert result is not None
    assert result.intent == "greeting"
    assert result.confidence == 1.0
    assert result.direct_response
    assert result.requires_retrieval is False
    assert result.requires_generation is False


def test_greeting_with_question():

    assert detect_greeting(
        "Hello, what are the hostel rules?"
    ) is None


def test_non_greeting():

    assert detect_greeting(
        "Explain machine learning"
    ) is None


# ---------------- SIGNAL DETECTION ----------------

def test_campus_signals():

    signals = detect_signals(
        "What are SASTRA's attendance rules?"
    )

    assert signals["university"] is True
    assert signals["campus_topic"] is True
    assert signals["campus_fact"] is True


def test_community_signals():

    signals = detect_signals(
        "What interview questions did seniors face?"
    )

    assert signals["community"] is True
    assert signals["placement"] is True


def test_guidance_signals():

    signals = detect_signals(
        "Suggest a preparation roadmap"
    )

    assert signals["guidance"] is True


def test_knowledge_group_detection():

    signals = detect_signals(
        "What are SASTRA's attendance rules?"
    )

    assert detect_knowledge_groups(signals) == [
        "campus"
    ]


# ---------------- CAMPUS INTENT ----------------

@pytest.mark.parametrize(
    "query",
    [
        "What are SASTRA's attendance rules?",
        "What are the hostel rules?",
        "What are the minimum passing marks?",
        "What is the academic calendar?",
        "What is the placement eligibility at SASTRA?",
        "What are the university fees?"
    ]
)
def test_campus_intent(query):

    result = classify_with_rules(query)

    assert result is not None
    assert result.intent == "campus"
    assert result.source_groups == ["campus"]
    assert result.requires_retrieval is True
    assert result.used_llm_router is False


# ---------------- PLACEMENT INTENT ----------------

@pytest.mark.parametrize(
    "query",
    [
        "What questions were asked in Fidelity interviews?",
        "Show me seniors' interview experiences",
        "What did seniors say about recruitment?",
        "Show community answers about internships",
        "What was asked in the technical round?"
    ]
)
def test_placement_intent(query):

    result = classify_with_rules(query)

    assert result is not None
    assert result.intent == "placement"
    assert result.source_groups == ["community"]


# ---------------- GENERAL INTENT ----------------

@pytest.mark.parametrize(
    "query",
    [
        "Explain random forest",
        "What is machine learning?",
        "Write a Python program for binary search",
        "Difference between SQL and MongoDB",
        "Implement merge sort",
        "How to prepare for interviews?",
        "Explain Fidelity interview preparation"
    ]
)
def test_general_intent(query):

    result = classify_with_rules(query)

    assert result is not None
    assert result.intent == "general"
    assert result.source_groups == []
    assert result.requires_retrieval is False


# ---------------- MIXED INTENT ----------------

def test_mixed_community_guidance():

    result = classify_with_rules(
        "Based on seniors' interview experiences, "
        "suggest a preparation roadmap"
    )

    assert result.intent == "mixed"
    assert result.source_groups == ["community"]


def test_mixed_campus_guidance():

    result = classify_with_rules(
        "Explain university attendance rules "
        "and suggest a study plan"
    )

    assert result.intent == "mixed"
    assert result.source_groups == ["campus"]


def test_mixed_knowledge_groups():

    result = classify_with_rules(
        "What are SASTRA's placement eligibility rules "
        "and seniors' interview experiences?"
    )

    assert result.intent == "mixed"

    assert set(result.source_groups) == {
        "campus",
        "community"
    }


# ---------------- RESPONSE PARSING ----------------

def test_valid_json_response():

    response = json.dumps({
        "intent": "campus",
        "confidence": 0.95,
        "source_groups": ["campus"],
        "reason": "University information"
    })

    result = parse_router_response(response)

    assert result.intent == "campus"
    assert result.confidence == 0.95
    assert result.used_llm_router is True
    assert result.routing_method == "llm"


def test_markdown_json_response():

    response = (
        '```json\n'
        '{"intent":"general",'
        '"confidence":0.95,'
        '"source_groups":[]}\n'
        '```'
    )

    result = parse_router_response(response)

    assert result.intent == "general"


@pytest.mark.parametrize(
    "response",
    [
        "",
        "invalid json",
        "[]",
        '{"intent":"unknown"}',
        '{"intent":"general","confidence":1.5,"source_groups":[]}',
        '{"intent":"general","confidence":true,"source_groups":[]}',
        '{"intent":"general","confidence":NaN,"source_groups":[]}',
        '{"intent":"campus","confidence":0.9,"source_groups":[]}',
        '{"intent":"general","confidence":0.9,"source_groups":["campus"]}',
        '{"intent":"mixed","confidence":0.9,"source_groups":[]}',
        '{"intent":"placement","confidence":0.9,"source_groups":["private"]}'
    ]
)
def test_invalid_router_response(response):

    with pytest.raises(ValueError):

        parse_router_response(response)


def test_duplicate_source_groups():

    response = json.dumps({
        "intent": "campus",
        "confidence": 0.95,
        "source_groups": [
            "campus",
            "campus"
        ]
    })

    result = parse_router_response(response)

    assert result.source_groups == ["campus"]


# ---------------- LLM CLASSIFICATION ----------------

def test_llm_classification():

    with patch(
        f"{MODULE}.generate_response",
        return_value=create_llm_response()
    ) as mock_generate:

        result = classify_with_llm(
            "Tell me something interesting"
        )

    assert result.intent == "general"
    assert result.used_llm_router is True

    mock_generate.assert_called_once()


def test_llm_failure():

    with patch(
        f"{MODULE}.generate_response",
        return_value={"success": False}
    ):

        with pytest.raises(RuntimeError):

            classify_with_llm(
                "Tell me something interesting"
            )


# ---------------- FALLBACK CLASSIFICATION ----------------

def test_fallback_campus():

    result = classify_with_fallback(
        "Tell me about SASTRA"
    )

    assert result.intent == "campus"
    assert result.routing_method == "fallback"


def test_fallback_community():

    result = classify_with_fallback(
        "Tell me about seniors"
    )

    assert result.intent == "placement"


def test_fallback_unknown():

    result = classify_with_fallback(
        "Tell me something"
    )

    assert result.direct_response
    assert result.requires_generation is False


# ---------------- ROUTING SAFETY ----------------

def test_prevent_campus_general_misclassification():

    incorrect_result = IntentResult(
        intent="general",
        confidence=0.95,
        used_llm_router=True
    )

    result = apply_routing_safety(
        "What are SASTRA's hostel rules?",
        incorrect_result
    )

    assert result.intent == "campus"
    assert result.requires_retrieval is True


def test_general_chat_disabled():

    with patch(
        f"{MODULE}.RAG_ENABLE_GENERAL_CHAT",
        False
    ):

        result = apply_routing_safety(
            "Explain Python",
            IntentResult(
                intent="general",
                confidence=0.90
            )
        )

    assert result.direct_response
    assert result.requires_generation is False


# ---------------- COMPLETE ROUTER TESTS ----------------

def test_rule_router_avoids_api_calls(router):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = router.route(
            "Explain binary search"
        )

    assert result.intent == "general"

    mock_generate.assert_not_called()


def test_greeting_avoids_api_calls(router):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = router.route("Hello")

    assert result.intent == "greeting"

    mock_generate.assert_not_called()


def test_ambiguous_question_uses_llm(router):

    with patch(
        f"{MODULE}.generate_response",
        return_value=create_llm_response()
    ) as mock_generate:

        result = router.route(
            "Tell me something interesting"
        )

    assert result.intent == "general"
    assert result.routing_method == "llm"

    mock_generate.assert_called_once()


def test_llm_exception_uses_fallback(router):

    with patch(
        f"{MODULE}.generate_response",
        side_effect=RuntimeError("API unavailable")
    ):

        result = router.route(
            "Tell me something interesting"
        )

    assert result.routing_method == "fallback"
    assert result.direct_response


def test_invalid_llm_json_uses_fallback(router):

    with patch(
        f"{MODULE}.generate_response",
        return_value={
            "success": True,
            "text": "Invalid JSON"
        }
    ):

        result = router.route(
            "Tell me something interesting"
        )

    assert result.routing_method == "fallback"


def test_low_confidence_uses_fallback(router):

    with patch(
        f"{MODULE}.generate_response",
        return_value=create_llm_response(
            confidence=0.30
        )
    ):

        result = router.route(
            "Tell me something interesting"
        )

    assert result.routing_method == "fallback"


def test_llm_router_disabled(router):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = router.route(
            "Tell me something interesting",
            use_llm=False
        )

    assert result.routing_method == "fallback"

    mock_generate.assert_not_called()


def test_empty_query_rejected(router):

    with pytest.raises(ValueError):

        router.route(" ")


def test_result_serialization(router):

    result = router.route(
        "What are SASTRA's hostel rules?"
    ).to_dict()

    assert result["intent"] == "campus"
    assert result["requires_retrieval"] is True
    assert result["requires_generation"] is True
    assert result["used_llm_router"] is False