import json

import pytest

from unittest.mock import patch

from langchain_core.documents import Document

from src.retrieval.retriever import RetrievedDocument

from src.generation.rag_chain import (
    RAGChain,
    parse_generated_answer,
    build_rag_prompt
)

from src.generation.general_chain import (
    GeneralChain,
    build_general_prompt
)

from src.generation.prompts import (
    RAG_SYSTEM_PROMPT,
    MIXED_SYSTEM_PROMPT,
    GENERAL_SYSTEM_PROMPT
)


RAG_MODULE = "src.generation.rag_chain"
GENERAL_MODULE = "src.generation.general_chain"


# ---------------- FIXTURES ----------------

@pytest.fixture
def rag_chain():
    return RAGChain()


@pytest.fixture
def general_chain():
    return GeneralChain()


@pytest.fixture
def documents():

    document = Document(
        id="test-chunk-1",
        page_content=(
            "Example university policy: students must "
            "maintain at least 75 percent attendance."
        ),
        metadata={
            "source_type": "university_pdf",
            "source_group": "campus",
            "source_id": "507f1f77bcf86cd799439011",
            "title": "Example Academic Regulations",
            "filename": "regulations.pdf",
            "page_number": 4
        }
    )

    return [
        RetrievedDocument(
            document=document,
            similarity_score=0.85,
            distance=0.15
        )
    ]


def create_rag_response(
    answer="The example attendance requirement is 75% [1].",
    status="answered"
):

    return {
        "success": True,
        "text": json.dumps({
            "status": status,
            "answer": answer
        }),
        "model": "test-model",
        "fallback_used": False,
        "usage": {
            "prompt_tokens": 100,
            "output_tokens": 50,
            "total_tokens": 150
        }
    }


# ---------------- RESPONSE PARSING ----------------

def test_valid_generated_answer():

    result = parse_generated_answer(
        '{"status":"answered","answer":"Test answer [1]."}'
    )

    assert result["status"] == "answered"
    assert result["answer"] == "Test answer [1]."


def test_markdown_json_response():

    result = parse_generated_answer(
        '```json\n'
        '{"status":"answered","answer":"Test answer."}'
        '\n```'
    )

    assert result["status"] == "answered"


@pytest.mark.parametrize(
    "response",
    [
        "",
        "invalid json",
        "[]",
        '{"status":"unknown","answer":"Test"}',
        '{"status":"answered","answer":""}',
        '{"status":"answered","answer":123}',
        '{"status":"answered"}'
    ]
)
def test_invalid_generated_answer(response):

    with pytest.raises(ValueError):
        parse_generated_answer(response)


# ---------------- PROMPT BUILDING ----------------

def test_rag_prompt():

    prompt = build_rag_prompt(
        question="What are the rules?",
        context="University rules",
        intent="campus"
    )

    payload = json.loads(prompt)

    assert payload["question"] == "What are the rules?"
    assert payload["knowledge_excerpts"] == "University rules"
    assert payload["intent"] == "campus"


def test_general_prompt():

    prompt = build_general_prompt(
        "Explain Python"
    )

    assert json.loads(prompt) == {
        "question": "Explain Python"
    }


# ---------------- GROUNDED GENERATION ----------------

def test_grounded_answer(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response()
    ) as mock_generate:

        result = rag_chain.generate(
            "What is the attendance requirement?",
            documents,
            intent="campus"
        )

    assert result.success is True
    assert result.status == "answered"
    assert result.grounded is True
    assert len(result.citations) == 1
    assert result.citations[0].page == 4

    mock_generate.assert_called_once()

    assert (
        mock_generate.call_args.kwargs["system_instruction"]
        == RAG_SYSTEM_PROMPT
    )


def test_empty_campus_context(rag_chain):

    with patch(
        f"{RAG_MODULE}.generate_response"
    ) as mock_generate:

        result = rag_chain.generate(
            "What are the hostel rules?",
            [],
            intent="campus"
        )

    assert result.status == "insufficient_context"
    assert result.grounded is False

    mock_generate.assert_not_called()


def test_empty_placement_context(rag_chain):

    with patch(
        f"{RAG_MODULE}.generate_response"
    ) as mock_generate:

        result = rag_chain.generate(
            "What questions did seniors face?",
            [],
            intent="placement"
        )

    assert result.status == "insufficient_context"

    mock_generate.assert_not_called()


def test_invalid_citation(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response(
            answer="Unsupported claim [9]."
        )
    ):

        result = rag_chain.generate(
            "What are the rules?",
            documents
        )

    assert result.success is False
    assert result.status == "generation_error"
    assert result.citations == []


def test_missing_citations(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response(
            answer="An answer without citations."
        )
    ):

        result = rag_chain.generate(
            "What are the rules?",
            documents
        )

    assert result.status == "insufficient_context"
    assert result.grounded is False


def test_llm_insufficient_context(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response(
            answer="Not enough information.",
            status="insufficient_context"
        )
    ):

        result = rag_chain.generate(
            "What is the hostel fee?",
            documents
        )

    assert result.status == "insufficient_context"
    assert result.citations == []


def test_partial_grounded_answer(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response(
            status="partial"
        )
    ):

        result = rag_chain.generate(
            "Explain attendance and hostel fees",
            documents
        )

    assert result.status == "partial"
    assert result.grounded is True


def test_rag_generation_failure(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        side_effect=RuntimeError("API unavailable")
    ):

        result = rag_chain.generate(
            "What are the rules?",
            documents
        )

    assert result.success is False
    assert result.status == "generation_error"


def test_invalid_rag_json(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value={
            "success": True,
            "text": "Invalid JSON"
        }
    ):

        result = rag_chain.generate(
            "What are the rules?",
            documents
        )

    assert result.status == "generation_error"


def test_invalid_rag_intent(rag_chain, documents):

    with pytest.raises(ValueError):

        rag_chain.generate(
            "Explain Python",
            documents,
            intent="general"
        )


# ---------------- MIXED GENERATION ----------------

def test_mixed_generation(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        True
    ), patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response(
            answer=(
                "Campus information: attendance is 75% [1].\n\n"
                "General guidance: maintain a study schedule."
            )
        )
    ) as mock_generate:

        result = rag_chain.generate(
            "Explain attendance and suggest a study plan",
            documents,
            intent="mixed"
        )

    assert result.intent == "mixed"
    assert result.grounded is True

    assert (
        mock_generate.call_args.kwargs["system_instruction"]
        == MIXED_SYSTEM_PROMPT
    )


def test_mixed_without_context(rag_chain):

    with patch(
        f"{RAG_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        True
    ), patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response(
            answer="Practice DSA and revise core subjects.",
            status="partial"
        )
    ):

        result = rag_chain.generate(
            "Based on seniors' experiences suggest a roadmap",
            [],
            intent="mixed"
        )

    assert result.status == "partial"
    assert result.grounded is False
    assert "Knowledge base limitation" in result.answer


def test_mixed_general_chat_disabled(rag_chain):

    with patch(
        f"{RAG_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        False
    ), patch(
        f"{RAG_MODULE}.generate_response"
    ) as mock_generate:

        result = rag_chain.generate(
            "Explain campus rules and suggest a plan",
            [],
            intent="mixed"
        )

    assert result.status == "insufficient_context"

    mock_generate.assert_not_called()


# ---------------- GENERAL GENERATION ----------------

def test_general_generation(general_chain):

    with patch(
        f"{GENERAL_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        True
    ), patch(
        f"{GENERAL_MODULE}.generate_response",
        return_value={
            "success": True,
            "text": "Binary search is a searching algorithm.",
            "model": "test-model",
            "fallback_used": False
        }
    ) as mock_generate:

        result = general_chain.generate(
            "Explain binary search"
        )

    assert result.success is True
    assert result.intent == "general"
    assert result.status == "answered"
    assert result.grounded is False
    assert result.citations == []

    assert (
        mock_generate.call_args.kwargs["system_instruction"]
        == GENERAL_SYSTEM_PROMPT
    )


def test_general_chat_disabled(general_chain):

    with patch(
        f"{GENERAL_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        False
    ), patch(
        f"{GENERAL_MODULE}.generate_response"
    ) as mock_generate:

        result = general_chain.generate(
            "Explain Python"
        )

    assert result.status == "disabled"

    mock_generate.assert_not_called()


def test_general_generation_failure(general_chain):

    with patch(
        f"{GENERAL_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        True
    ), patch(
        f"{GENERAL_MODULE}.generate_response",
        side_effect=RuntimeError("API unavailable")
    ):

        result = general_chain.generate(
            "Explain Python"
        )

    assert result.status == "generation_error"
    assert result.success is False


def test_empty_general_answer(general_chain):

    with patch(
        f"{GENERAL_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        True
    ), patch(
        f"{GENERAL_MODULE}.generate_response",
        return_value={
            "success": True,
            "text": " "
        }
    ):

        result = general_chain.generate(
            "Explain Python"
        )

    assert result.status == "generation_error"


def test_general_fallback_model(general_chain):

    with patch(
        f"{GENERAL_MODULE}.RAG_ENABLE_GENERAL_CHAT",
        True
    ), patch(
        f"{GENERAL_MODULE}.generate_response",
        return_value={
            "success": True,
            "text": "Python is a programming language.",
            "model": "fallback-model",
            "fallback_used": True
        }
    ):

        result = general_chain.generate(
            "Explain Python"
        )

    assert result.fallback_used is True
    assert result.model == "fallback-model"


def test_generation_serialization(rag_chain, documents):

    with patch(
        f"{RAG_MODULE}.generate_response",
        return_value=create_rag_response()
    ):

        result = rag_chain.generate(
            "What is the attendance requirement?",
            documents
        ).to_dict()

    assert result["success"] is True
    assert result["grounded"] is True
    assert result["citations"][0]["number"] == 1
    assert result["citations"][0]["page"] == 4
    assert result["usage"]["total_tokens"] == 150