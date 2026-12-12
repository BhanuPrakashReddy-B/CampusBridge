import json

import pytest

from unittest.mock import patch

from src.chatbot.memory import ConversationMemory

from src.generation.query_rewriter import (
    QueryRewriter,
    is_follow_up_question,
    build_rewrite_prompt,
    parse_rewrite_response
)


MODULE = "src.generation.query_rewriter"


# ---------------- FIXTURES ----------------

@pytest.fixture
def memory():

    return ConversationMemory([
        {
            "role": "user",
            "content": "Describe seniors' Fidelity interviews"
        },
        {
            "role": "assistant",
            "content": "The example experience included several rounds."
        }
    ])


@pytest.fixture
def rewriter():
    return QueryRewriter()


# ---------------- FOLLOW-UP DETECTION ----------------

@pytest.mark.parametrize(
    "query",
    [
        "What about the second round?",
        "How about the technical round?",
        "Explain it",
        "Tell me more",
        "Continue",
        "Make it simpler",
        "Give another example",
        "What did they ask?",
        "Explain the previous answer",
        "How does it work?"
    ]
)
def test_follow_up_detection(query):

    assert is_follow_up_question(query) is True


@pytest.mark.parametrize(
    "query",
    [
        "Hello",
        "Thank you",
        "Explain random forest",
        "What is Python?",
        "What are SASTRA's hostel rules?",
        "Implement binary search"
    ]
)
def test_standalone_question(query):

    assert is_follow_up_question(query) is False


# ---------------- PROMPT BUILDING ----------------

def test_rewrite_prompt(memory):

    prompt = build_rewrite_prompt(
        "What about the second round?",
        memory
    )

    payload = json.loads(prompt)

    assert len(payload["conversation_history"]) == 2

    assert payload["latest_user_message"] == (
        "What about the second round?"
    )


# ---------------- RESPONSE PARSING ----------------

def test_valid_rewrite_response():

    result = parse_rewrite_response(
        json.dumps({
            "rewritten_query": "Describe the Fidelity technical round",
            "needs_clarification": False
        })
    )

    assert result["needs_clarification"] is False

    assert result["rewritten_query"] == (
        "Describe the Fidelity technical round"
    )


@pytest.mark.parametrize(
    "response",
    [
        "",
        "invalid JSON",
        "[]",
        '{"rewritten_query":"","needs_clarification":false}',
        '{"rewritten_query":123,"needs_clarification":false}',
        '{"rewritten_query":"Question","needs_clarification":"false"}',
        '{"rewritten_query":"Question"}'
    ]
)
def test_invalid_rewrite_response(response):

    with pytest.raises(ValueError):
        parse_rewrite_response(response)


# ---------------- QUERY REWRITING ----------------

def test_successful_rewrite(rewriter, memory):

    with patch(
        f"{MODULE}.generate_response",
        return_value={
            "success": True,
            "text": json.dumps({
                "rewritten_query": (
                    "What happened during the second round "
                    "of seniors' Fidelity interviews?"
                ),
                "needs_clarification": False
            })
        }
    ) as mock_generate:

        result = rewriter.rewrite(
            "What about the second round?",
            memory
        )

    assert result.is_follow_up is True
    assert result.was_rewritten is True
    assert result.used_llm is True
    assert result.status == "rewritten"
    assert "Fidelity" in result.rewritten_query

    mock_generate.assert_called_once()


def test_no_history_skips_rewriting(rewriter):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = rewriter.rewrite(
            "Explain machine learning",
            ConversationMemory()
        )

    assert result.used_llm is False
    assert result.was_rewritten is False

    mock_generate.assert_not_called()


def test_standalone_skips_rewriting(rewriter, memory):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = rewriter.rewrite(
            "Explain random forest",
            memory
        )

    assert result.used_llm is False

    mock_generate.assert_not_called()


def test_greeting_skips_rewriting(rewriter, memory):

    with patch(
        f"{MODULE}.generate_response"
    ) as mock_generate:

        result = rewriter.rewrite(
            "Hello",
            memory
        )

    assert result.was_rewritten is False

    mock_generate.assert_not_called()


def test_rewriting_failure(rewriter, memory):

    with patch(
        f"{MODULE}.generate_response",
        side_effect=RuntimeError("API unavailable")
    ):

        result = rewriter.rewrite(
            "What about the second round?",
            memory
        )

    assert result.status == "rewrite_failed"
    assert result.needs_clarification is True


def test_clarification_required(rewriter, memory):

    with patch(
        f"{MODULE}.generate_response",
        return_value={
            "success": True,
            "text": json.dumps({
                "rewritten_query": "What about that?",
                "needs_clarification": True
            })
        }
    ):

        result = rewriter.rewrite(
            "What about that?",
            memory
        )

    assert result.needs_clarification is True
    assert result.status == "clarification_required"


def test_invalid_json_fallback(rewriter, memory):

    with patch(
        f"{MODULE}.generate_response",
        return_value={
            "success": True,
            "text": "Invalid JSON"
        }
    ):

        result = rewriter.rewrite(
            "Tell me more",
            memory
        )

    assert result.status == "rewrite_failed"
    assert result.needs_clarification is True