from src.ingestion.community_loader import (
    load_community_document,
    MAX_COMMUNITY_BATCH_SIZE
)

from src.ingestion.pdf_loader import load_university_pdf

from src.ingestion.web_loader import load_university_website

from src.vectorstore.store import (
    VectorStore,
    get_vector_store
)

from src.vectorstore.synchronization import (
    synchronize_source,
    delete_source,
    delete_question_knowledge
)


# ---------------- KNOWLEDGE INDEXER ----------------

class KnowledgeIndexer:

    def __init__(
        self,
        store: VectorStore | None = None
    ):

        self.store = (
            store
            if store is not None
            else get_vector_store()
        )


    # ---------------- INDEX COMMUNITY RECORD ----------------

    def index_community_record(
        self,
        record: dict
    ) -> dict:

        document = load_community_document(record)

        source_type = document.metadata["source_type"]

        source_id = document.metadata["source_id"]

        result = synchronize_source(
            source_type=source_type,
            source_id=source_id,
            documents=[document],
            store=self.store
        )

        return {
            "success": True,
            **result.to_dict()
        }


    # ---------------- INDEX COMMUNITY BATCH ----------------

    def index_community_batch(
        self,
        records: list[dict]
    ) -> dict:

        if not isinstance(records, list):
            raise ValueError("Community records must be a list")

        if len(records) > MAX_COMMUNITY_BATCH_SIZE:
            raise ValueError(
                "Community batch exceeds maximum size"
            )

        results = []
        failures = []
        seen_sources = set()

        total_added = 0
        total_retained = 0
        total_updated = 0
        total_deleted = 0

        for record in records:

            try:

                if not isinstance(record, dict):
                    raise ValueError("Invalid community record")

                document = load_community_document(record)

                source_type = document.metadata["source_type"]

                source_id = document.metadata["source_id"]

                source_key = (
                    source_type,
                    source_id
                )

                if source_key in seen_sources:
                    raise ValueError(
                        "Duplicate source in community batch"
                    )

                seen_sources.add(source_key)

                result = synchronize_source(
                    source_type=source_type,
                    source_id=source_id,
                    documents=[document],
                    store=self.store
                ).to_dict()

                results.append(result)

                total_added += result["added"]
                total_retained += result["retained"]
                total_updated += result["updated"]
                total_deleted += result["deleted"]

            except ValueError as error:

                failures.append({
                    "source_type": (
                        record.get("source_type")
                        if isinstance(record, dict)
                        else None
                    ),
                    "source_id": (
                        record.get("source_id")
                        if isinstance(record, dict)
                        else None
                    ),
                    "error": str(error)
                })

            except Exception:

                failures.append({
                    "source_type": (
                        record.get("source_type")
                        if isinstance(record, dict)
                        else None
                    ),
                    "source_id": (
                        record.get("source_id")
                        if isinstance(record, dict)
                        else None
                    ),
                    "error": "Knowledge indexing failed"
                })

        return {
            "success": len(failures) == 0,
            "submitted": len(records),
            "processed": len(results),
            "failed": len(failures),
            "total_added": total_added,
            "total_retained": total_retained,
            "total_updated": total_updated,
            "total_deleted": total_deleted,
            "results": results,
            "failures": failures
        }


    # ---------------- INDEX UNIVERSITY PDF ----------------

    def index_pdf(
        self,
        file_bytes: bytes,
        filename: str,
        source_id: str,
        title: str | None = None
    ) -> dict:

        data = load_university_pdf(
            file_bytes=file_bytes,
            filename=filename,
            source_id=source_id,
            title=title
        )

        result = synchronize_source(
            source_type=data["source_type"],
            source_id=data["source_id"],
            documents=data["documents"],
            store=self.store
        )

        return {
            "success": True,
            "title": data["title"],
            "filename": data["filename"],
            "content_hash": data["content_hash"],
            "file_size": data["file_size"],
            "page_count": data["page_count"],
            "readable_pages": data["readable_pages"],
            "empty_pages": data["empty_pages"],
            "character_count": data["character_count"],
            **result.to_dict()
        }


    # ---------------- INDEX UNIVERSITY WEBSITE ----------------

    def index_website(
        self,
        url: str,
        source_id: str,
        title: str | None = None
    ) -> dict:

        data = load_university_website(
            url=url,
            source_id=source_id,
            title=title
        )

        result = synchronize_source(
            source_type=data["source_type"],
            source_id=data["source_id"],
            documents=data["documents"],
            store=self.store
        )

        return {
            "success": True,
            "title": data["title"],
            "url": data["url"],
            "content_hash": data["content_hash"],
            "character_count": data["character_count"],
            **result.to_dict()
        }


    # ---------------- REMOVE KNOWLEDGE SOURCE ----------------

    def remove_source(
        self,
        source_type: str,
        source_id: str
    ) -> dict:

        if source_type == "community_question":

            result = delete_question_knowledge(
                source_id,
                self.store
            )

        else:

            result = delete_source(
                source_type,
                source_id,
                self.store
            )

        return {
            "success": True,
            **result
        }


    # ---------------- GET KNOWLEDGE STATISTICS ----------------

    def get_statistics(self) -> dict:

        return self.store.get_statistics()


# ---------------- GET KNOWLEDGE INDEXER ----------------

def get_knowledge_indexer() -> KnowledgeIndexer:

    return KnowledgeIndexer()