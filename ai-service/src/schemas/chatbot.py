from typing import Literal

from pydantic import BaseModel, Field, ConfigDict, field_validator

from config.rag_config import (
    RAG_MAX_QUESTION_LENGTH,
    RAG_MAX_HISTORY_MESSAGES
)


# ---------------- HISTORY MESSAGE ----------------

class HistoryMessage(BaseModel):

    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=20000)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Message content cannot be empty")

        return value


# ---------------- CHAT REQUEST ----------------

class ChatRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    question: str = Field(
        min_length=1,
        max_length=RAG_MAX_QUESTION_LENGTH
    )

    history: list[HistoryMessage] = Field(
        default_factory=list,
        max_length=RAG_MAX_HISTORY_MESSAGES
    )

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Question cannot be empty")

        return value


# ---------------- CITATION RESPONSE ----------------

class CitationResponse(BaseModel):

    number: int = Field(ge=1)
    source_type: str
    source_id: str
    source_group: str
    title: str
    similarity_score: float
    chunk_id: str = ""
    filename: str | None = None
    page: int | None = None
    url: str | None = None


# ---------------- CHAT RESPONSE ----------------

class ChatResponse(BaseModel):

    success: bool
    question: str
    search_query: str
    answer: str

    intent: Literal[
        "greeting",
        "campus",
        "placement",
        "general",
        "mixed"
    ]

    status: Literal[
        "answered",
        "partial",
        "insufficient_context",
        "clarification_required",
        "generation_error",
        "disabled"
    ]

    grounded: bool = False
    model: str | None = None
    fallback_used: bool = False
    usage: dict = Field(default_factory=dict)

    retrieved_count: int = Field(default=0, ge=0)
    context_length: int = Field(default=0, ge=0)

    citations: list[CitationResponse] = Field(
        default_factory=list
    )

    routing: dict = Field(default_factory=dict)
    rewriting: dict = Field(default_factory=dict)

    processing_time_ms: float = Field(ge=0)