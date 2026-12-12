from datetime import datetime, timedelta, timezone

import pytest

from src.vectorstore.reconciliation import (
    validate_snapshot,
    compare_sources
)

SOURCE_A = "507f1f77bcf86cd799439011"
SOURCE_B = "507f1f77bcf86cd799439012"
SOURCE_C = "507f1f77bcf86cd799439013"


@pytest.fixture
def snapshot():
    return {
        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "snapshot_complete": True,
        "sources": {
            "interview_experience": [SOURCE_A],
            "community_question": [SOURCE_B],
            "community_answer": []
        }
    }


def test_valid_snapshot(snapshot):
    result = validate_snapshot(snapshot)

    assert result["interview_experience"] == [SOURCE_A]


def test_incomplete_snapshot(snapshot):
    snapshot["snapshot_complete"] = False

    with pytest.raises(ValueError):
        validate_snapshot(snapshot)


def test_missing_source_type(snapshot):
    del snapshot["sources"]["community_answer"]

    with pytest.raises(ValueError):
        validate_snapshot(snapshot)


def test_unsupported_source_type(snapshot):
    snapshot["sources"]["private_message"] = []

    with pytest.raises(ValueError):
        validate_snapshot(snapshot)


def test_expired_snapshot(snapshot):
    snapshot["created_at"] = (
        datetime.now(timezone.utc)
        - timedelta(minutes=10)
    ).isoformat()

    with pytest.raises(ValueError):
        validate_snapshot(snapshot)


def test_invalid_source_id(snapshot):
    snapshot["sources"]["interview_experience"] = [
        "invalid-id"
    ]

    with pytest.raises(ValueError):
        validate_snapshot(snapshot)


def test_duplicate_source_ids(snapshot):
    snapshot["sources"]["interview_experience"] = [
        SOURCE_A,
        SOURCE_A
    ]

    result = validate_snapshot(snapshot)

    assert result["interview_experience"] == [SOURCE_A]


def test_compare_matching_sources():
    result = compare_sources(
        [SOURCE_A],
        [SOURCE_A]
    )

    assert result["matching_sources"] == 1
    assert result["stale_sources"] == []
    assert result["missing_sources"] == []


def test_detect_stale_sources():
    result = compare_sources(
        [SOURCE_A],
        [SOURCE_A, SOURCE_B]
    )

    assert result["stale_sources"] == [SOURCE_B]


def test_detect_missing_sources():
    result = compare_sources(
        [SOURCE_A, SOURCE_B],
        [SOURCE_A]
    )

    assert result["missing_sources"] == [SOURCE_B]


def test_detect_stale_and_missing_sources():
    result = compare_sources(
        [SOURCE_A, SOURCE_C],
        [SOURCE_A, SOURCE_B]
    )

    assert result["matching_sources"] == 1
    assert result["stale_sources"] == [SOURCE_B]
    assert result["missing_sources"] == [SOURCE_C]


def test_empty_sources():
    result = compare_sources([], [])

    assert result["active_sources"] == 0
    assert result["indexed_sources"] == 0


def test_all_sources_stale():
    result = compare_sources(
        [],
        [SOURCE_A, SOURCE_B]
    )

    assert len(result["stale_sources"]) == 2