import pytest

from langchain_core.documents import Document

from src.ingestion.community_loader import (
    validate_source_id,
    format_list,
    format_interview_rounds,
    load_community_document,
    load_community_documents
)


EXPERIENCE_ID = "507f1f77bcf86cd799439011"

QUESTION_ID = "507f1f77bcf86cd799439012"

ANSWER_ID = "507f1f77bcf86cd799439013"


@pytest.fixture
def experience():

    return {
        "source_type": "interview_experience",
        "source_id": EXPERIENCE_ID,
        "title": "Fidelity Interview Experience",
        "company": "Fidelity",
        "job_role": "Software Engineer Intern",
        "opportunity_type": "internship",
        "interview_type": "on_campus",
        "difficulty": "medium",
        "result": "selected",
        "description": "The interview focused on DSA and SQL.",
        "rounds": [
            {
                "round_name": "Technical Interview",
                "description": "Coding and SQL questions",
                "duration": "45 minutes",
                "questions": [
                    "Explain binary search",
                    "Explain SQL joins"
                ]
            }
        ],
        "preparation_tips": "Practice DSA regularly.",
        "tags": ["DSA", "SQL"]
    }


@pytest.fixture
def question():

    return {
        "source_type": "community_question",
        "source_id": QUESTION_ID,
        "title": "How to prepare for Fidelity interviews?",
        "description": "What topics should I study?",
        "category": "placements",
        "tags": ["Fidelity", "DSA"],
        "vote_score": 5,
        "is_solved": True
    }


@pytest.fixture
def answer():

    return {
        "source_type": "community_answer",
        "source_id": ANSWER_ID,
        "question_id": QUESTION_ID,
        "question_title": (
            "How to prepare for Fidelity interviews?"
        ),
        "question_description": (
            "What topics should I study?"
        ),
        "category": "placements",
        "content": "Practice arrays, trees and SQL joins.",
        "tags": ["Fidelity", "DSA"],
        "vote_score": 8,
        "is_accepted": True
    }


# ---------------- SOURCE ID VALIDATION ----------------

def test_valid_source_id():

    assert validate_source_id(
        EXPERIENCE_ID
    ) == EXPERIENCE_ID


def test_invalid_source_id():

    with pytest.raises(ValueError):
        validate_source_id("invalid-id")


# ---------------- LIST FORMATTING ----------------

def test_format_list():

    assert format_list(
        ["Python", "", "SQL", None]
    ) == "Python, SQL"


# ---------------- INTERVIEW ROUND FORMATTING ----------------

def test_format_interview_rounds(experience):

    result = format_interview_rounds(
        experience["rounds"]
    )

    assert "Technical Interview" in result
    assert "45 minutes" in result
    assert "Explain binary search" in result
    assert "Explain SQL joins" in result


def test_empty_interview_rounds():

    assert format_interview_rounds([]) == ""


def test_invalid_interview_rounds():

    with pytest.raises(ValueError):
        format_interview_rounds("invalid")


# ---------------- INTERVIEW EXPERIENCE LOADING ----------------

def test_load_interview_experience(experience):

    document = load_community_document(experience)

    assert isinstance(document, Document)

    assert "Fidelity" in document.page_content

    assert "Software Engineer Intern" in document.page_content

    assert "Technical Interview" in document.page_content

    assert "Practice DSA regularly" in document.page_content


def test_experience_metadata(experience):

    document = load_community_document(experience)

    assert document.metadata["source_type"] == (
        "interview_experience"
    )

    assert document.metadata["source_id"] == EXPERIENCE_ID

    assert document.metadata["company"] == "Fidelity"

    assert document.metadata["source_group"] == "community"

    assert document.metadata["citation_path"] == (
        f"/experiences/{EXPERIENCE_ID}"
    )


def test_missing_experience_company(experience):

    experience.pop("company")

    with pytest.raises(ValueError):
        load_community_document(experience)


# ---------------- QUESTION LOADING ----------------

def test_load_question(question):

    document = load_community_document(question)

    assert question["title"] in document.page_content

    assert question["description"] in document.page_content

    assert document.metadata["is_solved"] is True

    assert document.metadata["vote_score"] == 5


def test_question_without_accepted_answer(question):

    question["is_solved"] = False

    document = load_community_document(question)

    assert "No accepted answer" in document.page_content

    assert document.metadata["is_solved"] is False


# ---------------- ANSWER LOADING ----------------

def test_load_answer(answer):

    document = load_community_document(answer)

    assert answer["question_title"] in document.page_content

    assert answer["content"] in document.page_content

    assert document.metadata["question_id"] == QUESTION_ID

    assert document.metadata["is_accepted"] is True


def test_unaccepted_answer(answer):

    answer["is_accepted"] = False

    document = load_community_document(answer)

    assert "Not accepted" in document.page_content

    assert document.metadata["is_accepted"] is False


def test_answer_citation(answer):

    document = load_community_document(answer)

    assert document.metadata["citation_path"] == (
        f"/questions/{QUESTION_ID}#answer-{ANSWER_ID}"
    )


def test_invalid_answer_question_id(answer):

    answer["question_id"] = "invalid"

    with pytest.raises(ValueError):
        load_community_document(answer)


# ---------------- PRIVACY FILTERING ----------------

def test_private_fields_excluded(experience):

    experience["email"] = "private@example.com"

    experience["password"] = "private-password"

    experience["refreshToken"] = "private-token"

    document = load_community_document(experience)

    assert "private@example.com" not in document.page_content

    assert "private-password" not in document.page_content

    assert "private-token" not in document.page_content

    assert "email" not in document.metadata

    assert "password" not in document.metadata

    assert "refreshToken" not in document.metadata


# ---------------- INVALID SOURCE ----------------

def test_unsupported_source_type():

    with pytest.raises(ValueError):

        load_community_document({
            "source_type": "private_message"
        })


def test_invalid_record():

    with pytest.raises(ValueError):
        load_community_document("invalid-record")


# ---------------- BATCH LOADING ----------------

def test_load_multiple_documents(
    experience,
    question,
    answer
):

    documents = load_community_documents([
        experience,
        question,
        answer
    ])

    assert len(documents) == 3

    assert all(
        isinstance(document, Document)
        for document in documents
    )


def test_duplicate_sources(experience):

    documents = load_community_documents([
        experience,
        experience.copy()
    ])

    assert len(documents) == 1


def test_empty_batch():

    assert load_community_documents([]) == []


def test_excessive_batch(experience):

    with pytest.raises(ValueError):

        load_community_documents(
            [experience] * 101
        )


def test_invalid_batch():

    with pytest.raises(ValueError):
        load_community_documents("invalid")


def test_excessive_document_length(experience):

    experience["description"] = "a" * 100001

    with pytest.raises(ValueError):
        load_community_document(experience)