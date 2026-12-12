import logging

from dataclasses import asdict, is_dataclass

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form,
    Path
)

from config.rag_config import RAG_MAX_PDF_SIZE

from src.middleware.auth import verify_service_secret

from src.schemas.knowledge import (
    CommunityKnowledgeRequest,
    CommunityReconciliationRequest,
    WebsiteKnowledgeRequest,
    KnowledgeResponse,
    SourceType,
    OBJECT_ID_PATTERN
)

from src.vectorstore.indexer import get_knowledge_indexer


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/knowledge",
    tags=["Knowledge Management"],
    dependencies=[Depends(verify_service_secret)]
)


# ---------------- SERIALIZE INDEX RESULT ----------------

def serialize_result(result):

    if is_dataclass(result):
        return serialize_result(asdict(result))

    if isinstance(result, dict):

        return {
            key: serialize_result(value)
            for key, value in result.items()
            if key != "documents"
        }

    if isinstance(result, (list, tuple)):

        return [
            serialize_result(item)
            for item in result
        ]

    if hasattr(result, "to_dict"):
        return serialize_result(result.to_dict())

    return result


# ---------------- SYNCHRONIZE COMMUNITY KNOWLEDGE ----------------

@router.post(
    "/community",
    response_model=KnowledgeResponse
)
def index_community(
    request: CommunityKnowledgeRequest
):

    try:

        records = [
            record.model_dump()
            for record in request.records
        ]

        indexer = get_knowledge_indexer()

        result = indexer.index_community_batch(
            records
        )

        return {
            "success": True,
            "message": "Community synchronization processed",
            "data": {
                "received": len(records),
                "result": serialize_result(result)
            }
        }

    except ValueError:

        raise HTTPException(
            status_code=400,
            detail="Invalid community knowledge records"
        )

    except Exception as error:

        logger.error(
            "Community indexing failed: %s",
            type(error).__name__
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to synchronize community knowledge"
        )


# ---------------- INDEX UNIVERSITY PDF ----------------

@router.post(
    "/pdf",
    response_model=KnowledgeResponse
)
def index_pdf(
    file: UploadFile = File(...),

    source_id: str = Form(
        ...,
        pattern=OBJECT_ID_PATTERN
    ),

    title: str | None = Form(
        default=None,
        max_length=300
    )
):

    try:

        filename = file.filename or ""

        if not filename.lower().endswith(".pdf"):

            raise HTTPException(
                status_code=400,
                detail="Only PDF files are supported"
            )

        if (
            file.size is not None
            and file.size > RAG_MAX_PDF_SIZE
        ):

            raise HTTPException(
                status_code=413,
                detail="PDF exceeds the maximum allowed size"
            )

        file_bytes = file.file.read(
            RAG_MAX_PDF_SIZE + 1
        )

        if not file_bytes:

            raise HTTPException(
                status_code=400,
                detail="Uploaded PDF is empty"
            )

        if len(file_bytes) > RAG_MAX_PDF_SIZE:

            raise HTTPException(
                status_code=413,
                detail="PDF exceeds the maximum allowed size"
            )

        if not file_bytes.startswith(b"%PDF-"):

            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file"
            )

        indexer = get_knowledge_indexer()

        result = indexer.index_pdf(
            file_bytes=file_bytes,
            filename=filename,
            source_id=source_id.lower(),
            title=title
        )

        return {
            "success": True,
            "message": "PDF indexing completed",
            "data": serialize_result(result)
        }

    except HTTPException:
        raise

    except ValueError:

        raise HTTPException(
            status_code=400,
            detail="Unable to extract or index the supplied PDF"
        )

    except Exception as error:

        logger.error(
            "PDF indexing failed: %s",
            type(error).__name__
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to index university PDF"
        )

    finally:
        file.file.close()


# ---------------- INDEX UNIVERSITY WEBSITE ----------------

@router.post(
    "/website",
    response_model=KnowledgeResponse
)
def index_website(
    request: WebsiteKnowledgeRequest
):

    try:

        indexer = get_knowledge_indexer()

        result = indexer.index_website(
            url=request.url,
            source_id=request.source_id,
            title=request.title
        )

        return {
            "success": True,
            "message": "Website indexing completed",
            "data": serialize_result(result)
        }

    except ValueError:

        raise HTTPException(
            status_code=400,
            detail=(
                "Website could not be validated, "
                "accessed or processed"
            )
        )

    except Exception as error:

        logger.error(
            "Website indexing failed: %s",
            type(error).__name__
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to index university website"
        )


# ---------------- DELETE KNOWLEDGE SOURCE ----------------

@router.delete(
    "/sources/{source_type}/{source_id}",
    response_model=KnowledgeResponse
)
def delete_source(
    source_type: SourceType,

    source_id: str = Path(
        ...,
        pattern=OBJECT_ID_PATTERN
    )
):

    try:

        indexer = get_knowledge_indexer()

        result = indexer.remove_source(
            source_type=source_type,
            source_id=source_id.lower()
        )

        return {
            "success": True,
            "message": "Knowledge source deletion processed",
            "data": {
                "source_type": source_type,
                "source_id": source_id.lower(),
                "result": serialize_result(result)
            }
        }

    except ValueError:

        raise HTTPException(
            status_code=400,
            detail="Invalid knowledge source"
        )

    except Exception as error:

        logger.error(
            "Knowledge deletion failed: %s",
            type(error).__name__
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to delete knowledge source"
        )


# ---------------- KNOWLEDGE STATISTICS ----------------

@router.get(
    "/stats",
    response_model=KnowledgeResponse
)
def knowledge_statistics():

    try:

        indexer = get_knowledge_indexer()

        statistics = indexer.get_statistics()

        return {
            "success": True,
            "message": "Knowledge statistics retrieved",
            "data": statistics
        }

    except Exception as error:

        logger.error(
            "Knowledge statistics failed: %s",
            type(error).__name__
        )

        raise HTTPException(
            status_code=503,
            detail="Knowledge database is temporarily unavailable"
        )

# ---------------- RECONCILE AUTHORIZED COMMUNITY IDS ----------------

@router.post("/community/reconcile", response_model=KnowledgeResponse)
def reconcile_community(request: CommunityReconciliationRequest):
    from src.vectorstore.synchronization import reconcile_community_sources

    try:
        result = reconcile_community_sources(
            request.source_type, request.active_source_ids,
            snapshot_complete=True
        )
        return {"success": True, "message": "Reconciliation completed", "data": result}
    except Exception:
        logger.exception("Community reconciliation failed")
        raise HTTPException(status_code=503, detail="Reconciliation failed")
