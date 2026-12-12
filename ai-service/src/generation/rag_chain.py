import json
import re
import logging

from dataclasses import dataclass, field

from config.rag_config import RAG_ENABLE_GENERAL_CHAT

from src.generation.prompts import (
    RAG_SYSTEM_PROMPT,
    MIXED_SYSTEM_PROMPT
)

from src.generation.citation_manager import (
    Citation,
    format_context,
    validate_citations
)

from src.retrieval.retriever import (
    RetrievedDocument,
    validate_query
)

from src.services.gemini_service import generate_response


logger = logging.getLogger(__name__)

SUPPORTED_RAG_INTENTS = (
    "campus",
    "placement",
    "mixed"
)

SUPPORTED_ANSWER_STATUSES = (
    "answered",
    "partial",
    "insufficient_context"
)

MAX_GENERATED_ANSWER_LENGTH = 20000

INSUFFICIENT_CONTEXT_MESSAGE = (
    "I couldn't find enough relevant information in the "
    "CampusBridge knowledge base to answer your question reliably."
)

GENERATION_ERROR_MESSAGE = (
    "I'm unable to generate an answer right now. "
    "Please try again later."
)


# ---------------- GENERATION RESULT ----------------

@dataclass
class GenerationResult:
    answer: str
    intent: str
    status: str
    citations: list[Citation] = field(default_factory=list)
    grounded: bool = False
    model: str | None = None
    fallback_used: bool = False
    usage: dict = field(default_factory=dict)
    retrieved_count: int = 0
    context_length: int = 0

    @property
    def success(self) -> bool:
        return self.status != "generation_error"

    def to_dict(self) -> dict:

        return {
            "success": self.success,
            "answer": self.answer,
            "intent": self.intent,
            "status": self.status,
            "grounded": self.grounded,
            "model": self.model,
            "fallback_used": self.fallback_used,
            "usage": self.usage,
            "retrieved_count": self.retrieved_count,
            "context_length": self.context_length,
            "citations": [
                citation.to_dict()
                for citation in self.citations
            ]
        }


# ---------------- PARSE GENERATED ANSWER ----------------

def parse_generated_answer(response: str) -> dict:

    if not isinstance(response, str):
        raise ValueError("Invalid generated response")

    response = response.strip()

    if not response:
        raise ValueError("Generated response is empty")

    if len(response) > MAX_GENERATED_ANSWER_LENGTH:
        raise ValueError("Generated response is too long")

    if response.startswith("```"):

        response = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            response,
            flags=re.IGNORECASE
        ).strip()

    try:
        data = json.loads(response)

    except json.JSONDecodeError as error:
        raise ValueError(
            "Generated response contains invalid JSON"
        ) from error

    if not isinstance(data, dict):
        raise ValueError("Generated response must be an object")

    status = data.get("status")
    answer = data.get("answer")

    if status not in SUPPORTED_ANSWER_STATUSES:
        raise ValueError("Unsupported answer status")

    if not isinstance(answer, str) or not answer.strip():
        raise ValueError("Generated answer is empty")

    return {
        "status": status,
        "answer": answer.strip()
    }


# ---------------- BUILD RAG PROMPT ----------------

def build_rag_prompt(
    question: str,
    context: str,
    intent: str
) -> str:

    payload = {
        "question": question,
        "intent": intent,
        "knowledge_excerpts": context
    }

    return json.dumps(
        payload,
        ensure_ascii=False
    )


# ---------------- INSUFFICIENT CONTEXT RESULT ----------------

def insufficient_context_result(
    intent: str,
    retrieved_count: int = 0,
    context_length: int = 0
) -> GenerationResult:

    return GenerationResult(
        answer=INSUFFICIENT_CONTEXT_MESSAGE,
        intent=intent,
        status="insufficient_context",
        retrieved_count=retrieved_count,
        context_length=context_length
    )


# ---------------- GENERATION ERROR RESULT ----------------

def generation_error_result(
    intent: str,
    retrieved_count: int = 0,
    context_length: int = 0
) -> GenerationResult:

    return GenerationResult(
        answer=GENERATION_ERROR_MESSAGE,
        intent=intent,
        status="generation_error",
        retrieved_count=retrieved_count,
        context_length=context_length
    )


# ---------------- GROUNDED RAG CHAIN ----------------

class RAGChain:

    def generate(
        self,
        question: str,
        documents: list[RetrievedDocument],
        intent: str = "campus"
    ) -> GenerationResult:

        question = validate_query(question)

        if intent not in SUPPORTED_RAG_INTENTS:
            raise ValueError("Unsupported RAG intent")

        if not isinstance(documents, list):
            raise ValueError("Documents must be a list")

        formatted = format_context(documents)

        retrieved_count = len(documents)
        context_length = len(formatted.context)

        # Avoid API calls when grounded questions have no evidence.
        if not formatted.has_context and (
            intent != "mixed"
            or not RAG_ENABLE_GENERAL_CHAT
        ):

            return insufficient_context_result(
                intent=intent,
                retrieved_count=retrieved_count,
                context_length=context_length
            )

        allow_general_guidance = (
            intent == "mixed"
            and RAG_ENABLE_GENERAL_CHAT
        )

        system_prompt = (
            MIXED_SYSTEM_PROMPT
            if allow_general_guidance
            else RAG_SYSTEM_PROMPT
        )

        prompt = build_rag_prompt(
            question=question,
            context=formatted.context,
            intent=intent
        )

        try:

            response = generate_response(
                prompt=prompt,
                system_instruction=system_prompt
            )

            if not response.get("success"):
                raise RuntimeError("Gemini generation failed")

            generated = parse_generated_answer(
                response.get("text", "")
            )

        except Exception as error:

            logger.warning(
                "RAG generation failed: %s",
                type(error).__name__
            )

            return generation_error_result(
                intent=intent,
                retrieved_count=retrieved_count,
                context_length=context_length
            )

        answer = generated["answer"]
        status = generated["status"]

        result_metadata = {
            "intent": intent,
            "model": response.get("model"),
            "fallback_used": response.get(
                "fallback_used", False
            ),
            "usage": response.get("usage") or {},
            "retrieved_count": retrieved_count,
            "context_length": context_length
        }

        if status == "insufficient_context":

            return GenerationResult(
                answer=INSUFFICIENT_CONTEXT_MESSAGE,
                status="insufficient_context",
                **result_metadata
            )

        validation = validate_citations(
            answer,
            formatted.citations
        )

        # Never return an answer with fabricated citation numbers.
        if not validation["is_valid"]:

            logger.warning(
                "Generated answer contains invalid citations"
            )

            return GenerationResult(
                answer=(
                    "I couldn't produce an answer with reliable "
                    "source references. Please rephrase your question."
                ),
                status="generation_error",
                **result_metadata
            )

        # Grounded answers must reference retrieved evidence.
        if not validation["has_citations"]:

            if not allow_general_guidance:

                return GenerationResult(
                    answer=INSUFFICIENT_CONTEXT_MESSAGE,
                    status="insufficient_context",
                    **result_metadata
                )

            # Mixed questions may still receive general guidance.
            answer = (
                "**Knowledge base limitation:** I could not "
                "verify the requested campus or community information "
                "using available sources.\n\n"
                "**General guidance (not verified by CampusBridge):**\n\n"
                + answer
            )

            status = "partial"

        return GenerationResult(
            answer=answer,
            status=status,
            citations=validation["citations"],
            grounded=validation["has_citations"],
            **result_metadata
        )


# ---------------- GET RAG CHAIN ----------------

def get_rag_chain() -> RAGChain:

    return RAGChain()