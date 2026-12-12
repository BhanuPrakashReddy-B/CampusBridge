import json
import logging

from config.rag_config import RAG_ENABLE_GENERAL_CHAT

from src.generation.prompts import GENERAL_SYSTEM_PROMPT

from src.generation.rag_chain import (
    GenerationResult,
    generation_error_result,
    MAX_GENERATED_ANSWER_LENGTH
)

from src.retrieval.retriever import validate_query

from src.services.gemini_service import generate_response


logger = logging.getLogger(__name__)


# ---------------- BUILD GENERAL PROMPT ----------------

def build_general_prompt(question: str) -> str:

    return json.dumps(
        {"question": question},
        ensure_ascii=False
    )


# ---------------- GENERAL GENERATION CHAIN ----------------

class GeneralChain:

    def generate(
        self,
        question: str
    ) -> GenerationResult:

        question = validate_query(question)

        if not RAG_ENABLE_GENERAL_CHAT:

            return GenerationResult(
                answer=(
                    "General AI questions are currently disabled. "
                    "I can still help with university information "
                    "and CampusBridge community knowledge."
                ),
                intent="general",
                status="disabled"
            )

        prompt = build_general_prompt(question)

        try:

            response = generate_response(
                prompt=prompt,
                system_instruction=GENERAL_SYSTEM_PROMPT
            )

            if not response.get("success"):
                raise RuntimeError("Gemini generation failed")

            answer = response.get("text")

            if not isinstance(answer, str):
                raise ValueError("Invalid generated answer")

            answer = answer.strip()

            if not answer:
                raise ValueError("Generated answer is empty")

            if len(answer) > MAX_GENERATED_ANSWER_LENGTH:
                raise ValueError("Generated answer is too long")

            return GenerationResult(
                answer=answer,
                intent="general",
                status="answered",
                grounded=False,
                model=response.get("model"),
                fallback_used=response.get(
                    "fallback_used", False
                ),
                usage=response.get("usage") or {}
            )

        except Exception as error:

            logger.warning(
                "General generation failed: %s",
                type(error).__name__
            )

            return generation_error_result(
                intent="general"
            )


# ---------------- GET GENERAL CHAIN ----------------

def get_general_chain() -> GeneralChain:

    return GeneralChain()