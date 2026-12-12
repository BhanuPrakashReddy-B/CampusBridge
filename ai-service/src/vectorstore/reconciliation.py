"""Compare indexed community knowledge with authorized MongoDB records."""

import argparse
import json

from datetime import datetime, timezone
from pathlib import Path

from config.rag_config import (
    COMMUNITY_SOURCE_TYPES,
    RAG_PROCESSED_DIR
)

from src.ingestion.community_loader import validate_source_id

from src.vectorstore.store import get_vector_store

from src.vectorstore.synchronization import (
    get_indexed_source_ids,
    reconcile_community_sources
)

SNAPSHOT_PATH = RAG_PROCESSED_DIR / "community_snapshot.json"

MAX_SNAPSHOT_AGE_SECONDS = 300


# ---------------- VALIDATE SNAPSHOT ----------------

def validate_snapshot(snapshot: dict) -> dict:
    if not isinstance(snapshot, dict):
        raise ValueError("Invalid snapshot")

    if snapshot.get("snapshot_complete") is not True:
        raise ValueError("Incomplete snapshot")

    created_at = snapshot.get("created_at")

    if not isinstance(created_at, str):
        raise ValueError("Missing snapshot timestamp")

    timestamp = datetime.fromisoformat(
        created_at.replace("Z", "+00:00")
    )

    if timestamp.tzinfo is None:
        raise ValueError("Timestamp must include timezone")

    age = (
        datetime.now(timezone.utc) - timestamp
    ).total_seconds()

    if age < 0 or age > MAX_SNAPSHOT_AGE_SECONDS:
        raise ValueError("Snapshot is expired or invalid")

    sources = snapshot.get("sources")

    if not isinstance(sources, dict):
        raise ValueError("Invalid snapshot sources")

    if set(sources) != set(COMMUNITY_SOURCE_TYPES):
        raise ValueError("Snapshot must contain all source types")

    validated = {}

    for source_type in COMMUNITY_SOURCE_TYPES:
        source_ids = sources[source_type]

        if not isinstance(source_ids, list):
            raise ValueError("Source IDs must be a list")

        validated[source_type] = sorted({
            validate_source_id(source_id)
            for source_id in source_ids
        })

    return validated


# ---------------- LOAD SNAPSHOT ----------------

def load_snapshot(file_path: Path = SNAPSHOT_PATH) -> dict:
    with file_path.open("r", encoding="utf-8") as file:
        snapshot = json.load(file)

    return validate_snapshot(snapshot)


# ---------------- COMPARE SOURCE IDS ----------------

def compare_sources(
    active_source_ids: list[str],
    indexed_source_ids: list[str]
) -> dict:
    active = set(active_source_ids)
    indexed = set(indexed_source_ids)

    return {
        "active_sources": len(active),
        "indexed_sources": len(indexed),
        "stale_sources": sorted(indexed - active),
        "missing_sources": sorted(active - indexed),
        "matching_sources": len(active & indexed)
    }


# ---------------- RECONCILE COMMUNITY ----------------

def reconcile_snapshot(
    file_path: Path = SNAPSHOT_PATH,
    apply_changes: bool = False
) -> dict:
    sources = load_snapshot(file_path)
    store = get_vector_store()

    results = {}

    for source_type in COMMUNITY_SOURCE_TYPES:
        active_ids = sources[source_type]

        indexed_ids = get_indexed_source_ids(
            source_type,
            store=store
        )

        comparison = compare_sources(
            active_ids,
            indexed_ids
        )

        if apply_changes:
            comparison["reconciliation"] = (
                reconcile_community_sources(
                    source_type=source_type,
                    active_source_ids=active_ids,
                    snapshot_complete=True,
                    store=store
                )
            )

        results[source_type] = comparison

    return {
        "mode": "apply" if apply_changes else "dry_run",
        "results": results
    }


# ---------------- COMMAND LINE ----------------

if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--apply",
        action="store_true",
        help="Delete stale community knowledge"
    )

    args = parser.parse_args()

    result = reconcile_snapshot(
        apply_changes=args.apply
    )

    print(json.dumps(result, indent=4))