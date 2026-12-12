import logging

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    Depends,
    HTTPException
)

from config.config import (
    MAX_RESUME_SIZE,
    MAX_RESUME_SIZE_MB,
    MAX_JOB_DESCRIPTION_LENGTH
)

from src.middleware.auth import (
    verify_service_secret
)

from src.resume_analyzer.pdf_loader import (
    extract_pdf_text
)

from src.resume_analyzer.analyzer import (
    analyze_resume_text
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/resume",
    tags=["Resume Analyzer"],
    dependencies=[
        Depends(verify_service_secret)
    ]
)


# ---------------- ANALYZE RESUME ----------------

@router.post("/analyze")
def analyze_uploaded_resume(

    resume: UploadFile = File(...),

    job_description: str = Form(...),

    use_ai: bool = Form(False)

):

    try:

        filename = resume.filename or ""

        # Validate file extension

        if not filename.lower().endswith(".pdf"):

            raise HTTPException(
                status_code=400,
                detail="Only PDF resumes are supported"
            )

        # Validate content type

        if resume.content_type != "application/pdf":

            raise HTTPException(
                status_code=400,
                detail="Invalid resume content type"
            )

        # Validate job description

        job_description = job_description.strip()

        if not job_description:

            raise HTTPException(
                status_code=400,
                detail="Job description is required"
            )

        if len(job_description) > MAX_JOB_DESCRIPTION_LENGTH:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Job description cannot exceed "
                    f"{MAX_JOB_DESCRIPTION_LENGTH} characters"
                )
            )

        # Read bounded PDF content

        file_bytes = resume.file.read(
            MAX_RESUME_SIZE + 1
        )

        if len(file_bytes) > MAX_RESUME_SIZE:

            raise HTTPException(
                status_code=413,
                detail=(
                    f"Resume cannot exceed "
                    f"{MAX_RESUME_SIZE_MB} MB"
                )
            )

        # Extract PDF text

        pdf_data = extract_pdf_text(

            file_bytes=file_bytes,

            filename=filename
        )

        # Execute resume analysis pipeline

        result = analyze_resume_text(

            resume_text=pdf_data["text"],

            job_description=job_description,

            use_ai=use_ai
        )

        # Include resume metadata

        result["resume"] = {

            "filename": pdf_data["filename"],

            "page_count": pdf_data["page_count"],

            "file_size": pdf_data["file_size"],

            "character_count": pdf_data["character_count"],

            "empty_pages": pdf_data["empty_pages"]
        }

        return result

    except HTTPException:

        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from None

    except Exception:

        logger.exception(
            "Resume analysis failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to analyze the resume"
        ) from None

    finally:

        resume.file.close()