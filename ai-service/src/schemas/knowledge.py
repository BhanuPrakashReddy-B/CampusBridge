from typing import Literal

from pydantic import BaseModel, Field, ConfigDict, field_validator


# ---------------- SOURCE TYPES ----------------

SourceType = Literal[
    "interview_experience",
    "community_question",
    "community_answer",
    "university_pdf",
    "university_website"
]

CommunitySourceType = Literal[
    "interview_experience",
    "community_question",
    "community_answer"
]

OBJECT_ID_PATTERN = r"^[a-fA-F0-9]{24}$"


# ---------------- COMMUNITY KNOWLEDGE RECORD ----------------

class CommunityRecord(BaseModel):

    model_config = ConfigDict(extra="allow")

    source_type: CommunitySourceType

    source_id: str = Field(
        pattern=OBJECT_ID_PATTERN
    )

    @field_validator("source_id")
    @classmethod
    def normalize_source_id(cls, value: str) -> str:
        return value.lower()


# ---------------- COMMUNITY BATCH REQUEST ----------------

class CommunityKnowledgeRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    records: list[CommunityRecord] = Field(
        min_length=1,
        max_length=100
    )

    @field_validator("records")
    @classmethod
    def validate_records(
        cls,
        records: list[CommunityRecord]
    ) -> list[CommunityRecord]:

        seen = set()

        for record in records:

            identity = (
                record.source_type,
                record.source_id
            )

            if identity in seen:
                raise ValueError(
                    "Duplicate source in community batch"
                )

            seen.add(identity)

        return records


# ---------------- WEBSITE KNOWLEDGE REQUEST ----------------

class WebsiteKnowledgeRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    source_id: str = Field(
        pattern=OBJECT_ID_PATTERN
    )

    url: str = Field(
        min_length=1,
        max_length=2048
    )

    title: str | None = Field(
        default=None,
        max_length=300
    )

    @field_validator("source_id")
    @classmethod
    def normalize_source_id(cls, value: str) -> str:
        return value.lower()

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:

        value = value.strip()

        if not value.startswith("https://"):
            raise ValueError("Only HTTPS URLs are supported")

        return value

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:

        if value is None:
            return None

        value = value.strip()

        return value or None


# ---------------- KNOWLEDGE RESPONSE ----------------

class KnowledgeResponse(BaseModel):

    success: bool
    message: str
    data: dict | list

class CommunityReconciliationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source_type: CommunitySourceType
    active_source_ids: list[str] = Field(max_length=100000)
    snapshot_complete: Literal[True]

    @field_validator("active_source_ids")
    @classmethod
    def validate_ids(cls, values):
        import re
        if any(not re.fullmatch(OBJECT_ID_PATTERN, value) for value in values):
            raise ValueError("Invalid source ID")
        return sorted(set(value.lower() for value in values))
