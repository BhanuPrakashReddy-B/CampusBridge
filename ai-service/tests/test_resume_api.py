from unittest.mock import patch

import pytest

from fastapi.testclient import TestClient

from main import app

from config.config import AI_SERVICE_SECRET


client = TestClient(app)

MODULE = "src.routes.resume"


@pytest.fixture
def headers():

    return {
        "X-Service-Secret": AI_SERVICE_SECRET
    }


@pytest.fixture
def pdf_data():

    return {

        "filename": "resume.pdf",

        "text": "Skills\nPython, SQL",

        "page_count": 1,

        "file_size": 100,

        "character_count": 18,

        "empty_pages": []
    }


@pytest.fixture
def analysis_result():

    return {

        "success": True,

        "message": "Resume analyzed successfully",

        "analysis": {

            "scoring": {

                "overall_score": 80
            },

            "feedback": {

                "ai_generated": False
            }
        }
    }


# ---------------- SUCCESSFUL ANALYSIS ----------------

def test_successful_analysis(
    headers,
    pdf_data,
    analysis_result
):

    with (

        patch(

            f"{MODULE}.extract_pdf_text",

            return_value=pdf_data
        ),

        patch(

            f"{MODULE}.analyze_resume_text",

            return_value=analysis_result
        )

    ):

        response = client.post(

            "/api/resume/analyze",

            headers=headers,

            files={

                "resume": (

                    "resume.pdf",

                    b"%PDF-test",

                    "application/pdf"
                )
            },

            data={

                "job_description":
                    "Python developer",

                "use_ai": "false"
            }
        )

    assert response.status_code == 200

    assert response.json()["success"] is True

    assert response.json()["resume"]["page_count"] == 1


# ---------------- MISSING SERVICE SECRET ----------------

def test_missing_service_secret():

    response = client.post(

        "/api/resume/analyze",

        files={

            "resume": (

                "resume.pdf",

                b"%PDF-test",

                "application/pdf"
            )
        },

        data={

            "job_description": "Python developer"
        }
    )

    assert response.status_code == 401


# ---------------- INVALID SERVICE SECRET ----------------

def test_invalid_service_secret():

    response = client.post(

        "/api/resume/analyze",

        headers={

            "X-Service-Secret": "invalid-secret"
        },

        files={

            "resume": (

                "resume.pdf",

                b"%PDF-test",

                "application/pdf"
            )
        },

        data={

            "job_description": "Python developer"
        }
    )

    assert response.status_code == 403


# ---------------- MISSING RESUME ----------------

def test_missing_resume(headers):

    response = client.post(

        "/api/resume/analyze",

        headers=headers,

        data={

            "job_description": "Python developer"
        }
    )

    assert response.status_code == 422


# ---------------- INVALID FILE EXTENSION ----------------

def test_invalid_file_extension(headers):

    response = client.post(

        "/api/resume/analyze",

        headers=headers,

        files={

            "resume": (

                "resume.txt",

                b"Sample resume",

                "text/plain"
            )
        },

        data={

            "job_description": "Python developer"
        }
    )

    assert response.status_code == 400


# ---------------- INVALID CONTENT TYPE ----------------

def test_invalid_content_type(headers):

    response = client.post(

        "/api/resume/analyze",

        headers=headers,

        files={

            "resume": (

                "resume.pdf",

                b"%PDF-test",

                "text/plain"
            )
        },

        data={

            "job_description": "Python developer"
        }
    )

    assert response.status_code == 400


# ---------------- EMPTY JOB DESCRIPTION ----------------

def test_empty_job_description(headers):

    response = client.post(

        "/api/resume/analyze",

        headers=headers,

        files={

            "resume": (

                "resume.pdf",

                b"%PDF-test",

                "application/pdf"
            )
        },

        data={

            "job_description": "   "
        }
    )

    assert response.status_code == 400


# ---------------- LONG JOB DESCRIPTION ----------------

def test_long_job_description(headers):

    with patch(

        f"{MODULE}.MAX_JOB_DESCRIPTION_LENGTH",

        20
    ):

        response = client.post(

            "/api/resume/analyze",

            headers=headers,

            files={

                "resume": (

                    "resume.pdf",

                    b"%PDF-test",

                    "application/pdf"
                )
            },

            data={

                "job_description": "Python " * 20
            }
        )

    assert response.status_code == 400


# ---------------- LARGE RESUME ----------------

def test_large_resume(headers):

    with patch(

        f"{MODULE}.MAX_RESUME_SIZE",

        10
    ):

        response = client.post(

            "/api/resume/analyze",

            headers=headers,

            files={

                "resume": (

                    "resume.pdf",

                    b"%PDF-" + b"x" * 100,

                    "application/pdf"
                )
            },

            data={

                "job_description": "Python developer"
            }
        )

    assert response.status_code == 413


# ---------------- INVALID PDF ----------------

def test_invalid_pdf(headers):

    response = client.post(

        "/api/resume/analyze",

        headers=headers,

        files={

            "resume": (

                "resume.pdf",

                b"Invalid PDF content",

                "application/pdf"
            )
        },

        data={

            "job_description": "Python developer"
        }
    )

    assert response.status_code == 400


# ---------------- ANALYSIS FAILURE ----------------

def test_analysis_failure(
    headers,
    pdf_data
):

    with (

        patch(

            f"{MODULE}.extract_pdf_text",

            return_value=pdf_data
        ),

        patch(

            f"{MODULE}.analyze_resume_text",

            side_effect=RuntimeError(
                "Simulated model error"
            )
        )

    ):

        response = client.post(

            "/api/resume/analyze",

            headers=headers,

            files={

                "resume": (

                    "resume.pdf",

                    b"%PDF-test",

                    "application/pdf"
                )
            },

            data={

                "job_description": "Python developer"
            }
        )

    assert response.status_code == 500

    assert response.json()["detail"] == (
        "Unable to analyze the resume"
    )


# ---------------- DEFAULT AI DISABLED ----------------

def test_default_ai_disabled(
    headers,
    pdf_data,
    analysis_result
):

    with (

        patch(

            f"{MODULE}.extract_pdf_text",

            return_value=pdf_data
        ),

        patch(

            f"{MODULE}.analyze_resume_text",

            return_value=analysis_result

        ) as mock_analyze

    ):

        response = client.post(

            "/api/resume/analyze",

            headers=headers,

            files={

                "resume": (

                    "resume.pdf",

                    b"%PDF-test",

                    "application/pdf"
                )
            },

            data={

                "job_description": "Python developer"
            }
        )

    assert response.status_code == 200

    assert mock_analyze.call_args.kwargs[
        "use_ai"
    ] is False