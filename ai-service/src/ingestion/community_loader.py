import re

from langchain_core.documents import Document

from config.rag_config import COMMUNITY_SOURCE_TYPES


OBJECT_ID_PATTERN = re.compile(r"^[a-fA-F0-9]{24}$")

MAX_COMMUNITY_BATCH_SIZE = 100

MAX_DOCUMENT_CHARACTERS = 100000


# ---------------- VALIDATE SOURCE ID ----------------

def validate_source_id(source_id: str) -> str:

    if (
        not isinstance(source_id, str)
        or not OBJECT_ID_PATTERN.fullmatch(source_id)
    ):
        raise ValueError("Invalid community source ID")

    return source_id.lower()


# ---------------- FORMAT TEXT ----------------

def format_text(value) -> str:

    if value is None:
        return ""

    return str(value).strip()


def format_label(value) -> str:

    return format_text(value).replace("_", " ")


def format_list(values: list) -> str:

    if not isinstance(values, list):
        return ""

    return ", ".join(
        value.strip()
        for value in values
        if isinstance(value, str) and value.strip()
    )


# ---------------- VALIDATE REQUIRED FIELDS ----------------

def require_text(record: dict, field: str) -> str:

    value = record.get(field)

    if not isinstance(value, str) or not value.strip():

        raise ValueError(
            f"Missing or invalid required field: {field}"
        )

    return value.strip()


# ---------------- BUILD METADATA ----------------

def build_metadata(record: dict, title: str) -> dict:

    source_type = record.get("source_type")

    if source_type not in COMMUNITY_SOURCE_TYPES:
        raise ValueError("Unsupported community source type")

    source_id = validate_source_id(
        record.get("source_id")
    )

    metadata = {
        "source_type": source_type,
        "source_id": source_id,
        "source_group": "community",
        "title": title,
        "created_at": format_text(
            record.get("created_at")
        ),
        "updated_at": format_text(
            record.get("updated_at")
        )
    }

    return metadata


# ---------------- CREATE DOCUMENT ----------------

def create_document(
    sections: list[str],
    metadata: dict
) -> Document:

    content = "\n\n".join(
        section.strip()
        for section in sections
        if section and section.strip()
    )

    if not content:
        raise ValueError("Community document is empty")

    if len(content) > MAX_DOCUMENT_CHARACTERS:

        raise ValueError(
            "Community document exceeds maximum length"
        )

    return Document(
        page_content=content,
        metadata=metadata
    )


# ---------------- FORMAT INTERVIEW ROUNDS ----------------

def format_interview_rounds(rounds: list) -> str:

    if not isinstance(rounds, list):
        raise ValueError("Interview rounds must be a list")

    formatted_rounds = []

    for number, interview_round in enumerate(
        rounds,
        start=1
    ):

        if not isinstance(interview_round, dict):
            raise ValueError("Invalid interview round")

        round_name = format_text(
            interview_round.get("round_name")
        ) or f"Round {number}"

        lines = [f"Round {number}: {round_name}"]

        duration = format_text(
            interview_round.get("duration")
        )

        description = format_text(
            interview_round.get("description")
        )

        questions = interview_round.get(
            "questions",
            []
        )

        if duration:
            lines.append(f"Duration: {duration}")

        if description:
            lines.append(f"Description: {description}")

        if isinstance(questions, list):

            valid_questions = [
                question.strip()
                for question in questions
                if isinstance(question, str)
                and question.strip()
            ]

            if valid_questions:

                lines.append("Questions asked:")

                for index, question in enumerate(
                    valid_questions,
                    start=1
                ):
                    lines.append(f"{index}. {question}")

        formatted_rounds.append(
            "\n".join(lines)
        )

    return "\n\n".join(formatted_rounds)


# ---------------- LOAD INTERVIEW EXPERIENCE ----------------

def load_interview_experience(record: dict) -> Document:

    title = require_text(record, "title")
    company = require_text(record, "company")
    description = require_text(record, "description")

    sections = [
        "Knowledge type: Student interview experience",
        f"Title: {title}",
        f"Company: {company}"
    ]

    fields = {
        "Job role": record.get("job_role"),
        "Opportunity type": record.get("opportunity_type"),
        "Interview type": record.get("interview_type"),
        "Interview date": record.get("interview_date"),
        "Difficulty": record.get("difficulty"),
        "Reported result": record.get("result")
    }

    for label, value in fields.items():

        text = format_label(value)

        if text:
            sections.append(f"{label}: {text}")

    sections.append(
        f"Interview experience:\n{description}"
    )

    rounds = format_interview_rounds(
        record.get("rounds", [])
    )

    if rounds:
        sections.append(f"Interview rounds:\n{rounds}")

    preparation_tips = format_text(
        record.get("preparation_tips")
    )

    if preparation_tips:

        sections.append(
            f"Preparation tips:\n{preparation_tips}"
        )

    tags = format_list(record.get("tags", []))

    if tags:
        sections.append(f"Tags: {tags}")

    metadata = build_metadata(record, title)

    metadata.update({
        "company": company,
        "job_role": format_text(
            record.get("job_role")
        ),
        "opportunity_type": format_text(
            record.get("opportunity_type")
        ),
        "interview_type": format_text(
            record.get("interview_type")
        ),
        "interview_date": format_text(
            record.get("interview_date")
        ),
        "difficulty": format_text(
            record.get("difficulty")
        ),
        "result": format_text(
            record.get("result")
        ),
        "tags": tags,
        "citation_path": (
            f"/experiences/{metadata['source_id']}"
        )
    })

    return create_document(sections, metadata)


# ---------------- LOAD COMMUNITY QUESTION ----------------

def load_community_question(record: dict) -> Document:

    title = require_text(record, "title")

    description = require_text(
        record,
        "description"
    )

    category = format_label(
        record.get("category")
    )

    tags = format_list(
        record.get("tags", [])
    )

    is_solved = record.get("is_solved") is True

    sections = [
        "Knowledge type: Student community question",
        f"Question: {title}",
        f"Description:\n{description}"
    ]

    if category:
        sections.append(f"Category: {category}")

    if tags:
        sections.append(f"Tags: {tags}")

    sections.append(
        "Status: Accepted answer available"
        if is_solved
        else "Status: No accepted answer"
    )

    metadata = build_metadata(record, title)

    metadata.update({
        "category": format_text(
            record.get("category")
        ),
        "tags": tags,
        "is_solved": is_solved,
        "vote_score": int(
            record.get("vote_score", 0)
        ),
        "citation_path": (
            f"/questions/{metadata['source_id']}"
        )
    })

    return create_document(sections, metadata)


# ---------------- LOAD COMMUNITY ANSWER ----------------

def load_community_answer(record: dict) -> Document:

    question_id = validate_source_id(
        record.get("question_id")
    )

    question_title = require_text(
        record,
        "question_title"
    )

    content = require_text(
        record,
        "content"
    )

    question_description = format_text(
        record.get("question_description")
    )

    category = format_label(
        record.get("category")
    )

    tags = format_list(
        record.get("tags", [])
    )

    is_accepted = record.get("is_accepted") is True

    sections = [
        "Knowledge type: Student community answer",
        f"Question: {question_title}"
    ]

    if question_description:

        sections.append(
            f"Question description:\n{question_description}"
        )

    if category:
        sections.append(f"Category: {category}")

    sections.append(
        f"Community answer:\n{content}"
    )

    sections.append(
        "Answer status: Accepted by question author"
        if is_accepted
        else "Answer status: Not accepted"
    )

    if tags:
        sections.append(f"Tags: {tags}")

    metadata = build_metadata(
        record,
        question_title
    )

    metadata.update({
        "question_id": question_id,
        "category": format_text(
            record.get("category")
        ),
        "tags": tags,
        "is_accepted": is_accepted,
        "vote_score": int(
            record.get("vote_score", 0)
        ),
        "citation_path": (
            f"/questions/{question_id}"
            f"#answer-{metadata['source_id']}"
        )
    })

    return create_document(sections, metadata)


# ---------------- LOAD SINGLE COMMUNITY DOCUMENT ----------------

def load_community_document(record: dict) -> Document:

    if not isinstance(record, dict):
        raise ValueError("Community record must be a dictionary")

    source_type = record.get("source_type")

    if source_type == "interview_experience":
        return load_interview_experience(record)

    if source_type == "community_question":
        return load_community_question(record)

    if source_type == "community_answer":
        return load_community_answer(record)

    raise ValueError("Unsupported community source type")


# ---------------- LOAD COMMUNITY DOCUMENT BATCH ----------------

def load_community_documents(
    records: list[dict]
) -> list[Document]:

    if not isinstance(records, list):
        raise ValueError("Community records must be a list")

    if len(records) > MAX_COMMUNITY_BATCH_SIZE:

        raise ValueError(
            f"Community batch cannot exceed "
            f"{MAX_COMMUNITY_BATCH_SIZE} records"
        )

    documents = []
    seen_sources = set()

    for record in records:

        document = load_community_document(record)

        source_key = (
            document.metadata["source_type"],
            document.metadata["source_id"]
        )

        if source_key in seen_sources:
            continue

        seen_sources.add(source_key)

        documents.append(document)

    return documents